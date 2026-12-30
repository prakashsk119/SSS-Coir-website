import * as THREE from 'three';

export interface CutoutOptions {
  /** Minimum perceived brightness (0-255) for background pixel removal */
  minLuma?: number;
  /** Maximum RGB channel spread (saturation-like) for neutral background */
  maxSpread?: number;
  /** Remove interior trapped neutral-white pockets (great for fibre bundles & husks) */
  removeInteriorWhite?: boolean;
  /** Soft feather threshold width for smooth anti-aliased blending */
  lumaRamp?: number;
  /** Optional fraction of bottom height to suppress soft studio floor shadow */
  cropBottomFraction?: number;
  /** Soft radial/edge mask margin (0-0.25) so rectangular edges never appear */
  edgeFeatherMargin?: number;
  /** Max texture dimension to keep GPU upload fast */
  maxSize?: number;
  /** Feather radius passes for smooth anti-aliased edges */
  featherPasses?: number;
}

/**
 * Loads a studio product photo on a neutral white/light-gray background and
 * produces a clean, defringed alpha-masked THREE.CanvasTexture that blends
 * seamlessly into deep emerald (#071A14) with zero white pockets or halos.
 */
export function loadCutoutTexture(
  url: string,
  options: CutoutOptions = {}
): Promise<{ texture: THREE.CanvasTexture; aspect: number }> {
  const {
    minLuma = 205,
    maxSpread = 34,
    removeInteriorWhite = false,
    lumaRamp = 32,
    cropBottomFraction = 0,
    edgeFeatherMargin = 0.04,
    maxSize = 1024,
    featherPasses = 2,
  } = options;

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const aspect = w / h;

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        reject(new Error('Canvas 2D context unavailable'));
        return;
      }

      ctx.drawImage(img, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;

      const total = w * h;
      const isBg = new Uint8Array(total);
      const queue = new Int32Array(total);
      let head = 0;
      let tail = 0;
      const bottomCutY = Math.floor(h * (1 - cropBottomFraction));

      const matchesBackground = (idx: number, x: number, y: number) => {
        if (y >= bottomCutY && cropBottomFraction > 0) return true;
        const p = idx * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const spread = maxC - minC;
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;

        if (luma >= minLuma && spread <= maxSpread) return true;
        if (cropBottomFraction > 0 && y > h * 0.84 && luma >= 140 && spread <= 22) {
          return true;
        }
        if (
          luma >= minLuma - 28 &&
          spread <= 28 &&
          b >= r - 10 &&
          (x < w * 0.1 || x > w * 0.9 || y < h * 0.1 || y > h * 0.9)
        ) {
          return true;
        }
        return false;
      };

      const push = (x: number, y: number) => {
        if (x < 0 || x >= w || y < 0 || y >= h) return;
        const idx = y * w + x;
        if (isBg[idx]) return;
        if (!matchesBackground(idx, x, y)) return;
        isBg[idx] = 1;
        queue[tail++] = idx;
      };

      // Edge-connected flood-fill
      for (let x = 0; x < w; x++) {
        push(x, 0);
        push(x, h - 1);
      }
      for (let y = 0; y < h; y++) {
        push(0, y);
        push(w - 1, y);
      }
      while (head < tail) {
        const idx = queue[head++];
        const x = idx % w;
        const y = (idx - x) / w;
        push(x + 1, y);
        push(x - 1, y);
        push(x, y + 1);
        push(x, y - 1);
      }

      // Build continuous smooth alpha mask (0..1)
      const alpha = new Float32Array(total);
      for (let i = 0; i < total; i++) {
        if (isBg[i]) {
          alpha[i] = 0;
          continue;
        }
        const p = i * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const spread = Math.max(r, g, b) - Math.min(r, g, b);
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;

        let a = 1;
        if (removeInteriorWhite) {
          // Softly knock out trapped neutral white/beige gaps inside fibres & husks
          const neutrality = 1 - Math.min(1, Math.max(0, (spread - 18) / 36));
          const brightness = Math.min(1, Math.max(0, (luma - (minLuma - lumaRamp)) / lumaRamp));
          a = 1 - neutrality * brightness;

          // Also suppress pale neutral grey-brown fuzz pockets completely
          if (luma > 165 && spread < 26) a = 0;
          else if (luma > 145 && spread < 22) a *= 0.25;
        }

        // Subtle outer border feather so rectangular canvas edge never shows
        if (edgeFeatherMargin > 0) {
          const x = i % w;
          const y = (i - x) / w;
          const nx = Math.min(x / w, (w - 1 - x) / w);
          const ny = Math.min(y / h, (h - 1 - y) / h);
          const edgeDist = Math.min(nx, ny);
          if (edgeDist < edgeFeatherMargin) {
            const ef = edgeDist / edgeFeatherMargin;
            a *= ef * ef * (3 - 2 * ef);
          }
        }

        alpha[i] = a;
      }

      // Smooth alpha transition passes
      for (let pass = 0; pass < featherPasses; pass++) {
        const next = new Float32Array(alpha);
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            if (alpha[idx] === 0) continue;
            const avg =
              (alpha[idx - 1] +
                alpha[idx + 1] +
                alpha[idx - w] +
                alpha[idx + w]) *
              0.25;
            next[idx] = Math.min(alpha[idx], avg * 1.08);
          }
        }
        alpha.set(next);
      }

      // Color defringe: pull pale white edge pixels warmly into natural dark coir brown
      for (let i = 0; i < total; i++) {
        const p = i * 4;
        const a = alpha[i];
        if (a <= 0.01) {
          data[p + 3] = 0;
          continue;
        }
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        const spread = Math.max(r, g, b) - Math.min(r, g, b);

        // Defringe semi-transparent pixels OR bright low-saturation rim fuzz
        if (a < 0.92 || (removeInteriorWhite && luma > 135 && spread < 48)) {
          const factor = Math.min(1, Math.max(0.28, a));
          // Gently warm toward natural coir umber (#4A2F19 = 74, 47, 25)
          data[p] = Math.round(r * factor + 74 * (1 - factor) * 0.65);
          data[p + 1] = Math.round(g * factor + 47 * (1 - factor) * 0.65);
          data[p + 2] = Math.round(b * factor + 25 * (1 - factor) * 0.65);
        }
        data[p + 3] = Math.round(Math.min(1, Math.max(0, a)) * 255);
      }

      ctx.putImageData(imageData, 0, 0);

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.premultiplyAlpha = false;
      texture.needsUpdate = true;
      resolve({ texture, aspect });
    };
    img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
    img.src = url;
  });
}
