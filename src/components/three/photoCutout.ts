import * as THREE from 'three';

export interface CutoutOptions {
  /** Minimum perceived brightness (0-255) for background pixel removal */
  minLuma?: number;
  /** Maximum RGB channel spread (saturation-like) for neutral background */
  maxSpread?: number;
  /** Optional fraction of bottom height to suppress soft studio floor shadow */
  cropBottomFraction?: number;
  /** Max texture dimension to keep GPU upload fast */
  maxSize?: number;
  /** Feather radius passes for smooth anti-aliased edges */
  featherPasses?: number;
}

/**
 * Loads a studio product photo on a neutral white/light-gray background and
 * produces a clean alpha-masked THREE.CanvasTexture using edge-connected
 * flood-fill (preserving interior highlights & coconut germination eyes).
 */
export function loadCutoutTexture(
  url: string,
  options: CutoutOptions = {}
): Promise<{ texture: THREE.CanvasTexture; aspect: number }> {
  const {
    minLuma = 205,
    maxSpread = 34,
    cropBottomFraction = 0,
    maxSize = 1024,
    featherPasses = 1,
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

      // Sample edge background colour for adaptive matching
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

        // Neutral light background (white / light gray / subtle shadow gray)
        if (luma >= minLuma && spread <= maxSpread) return true;
        // Soft floor shadow strip near bottom edge of studio green coconut
        if (cropBottomFraction > 0 && y > h * 0.84 && luma >= 140 && spread <= 22) {
          return true;
        }
        // Subtle cool-tinted light border for outdoor-lit white card backgrounds
        if (luma >= minLuma - 28 && spread <= 26 && b >= r - 6 && (x < w * 0.08 || x > w * 0.92 || y < h * 0.08 || y > h * 0.92)) {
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

      // Seed flood-fill from all four outer borders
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

      // Apply background transparency & subtle white-fringe defringing
      const alpha = new Float32Array(total);
      for (let i = 0; i < total; i++) {
        alpha[i] = isBg[i] ? 0 : 1;
      }

      for (let pass = 0; pass < featherPasses; pass++) {
        const next = new Float32Array(alpha);
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            if (isBg[idx]) continue;
            const avg =
              (alpha[idx - 1] +
                alpha[idx + 1] +
                alpha[idx - w] +
                alpha[idx + w]) *
              0.25;
            if (avg < 0.99) {
              next[idx] = Math.min(alpha[idx], avg * 1.15);
            }
          }
        }
        alpha.set(next);
      }

      // Darken white edge halo slightly so subject blends cleanly onto #071A14
      for (let i = 0; i < total; i++) {
        const p = i * 4;
        const a = alpha[i];
        if (a > 0 && a < 0.95) {
          data[p] = Math.round(data[p] * (0.45 + 0.55 * a));
          data[p + 1] = Math.round(data[p + 1] * (0.45 + 0.55 * a));
          data[p + 2] = Math.round(data[p + 2] * (0.45 + 0.55 * a));
        }
        data[p + 3] = Math.round(a * 255);
      }

      ctx.putImageData(imageData, 0, 0);

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;
      resolve({ texture, aspect });
    };
    img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
    img.src = url;
  });
}
