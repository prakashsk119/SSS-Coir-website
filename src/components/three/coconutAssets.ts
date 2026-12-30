import * as THREE from 'three';

/**
 * GLB-ready asset manifest for the 6-stage coconut-to-coco-peat hero journey.
 * Supply optimized, Draco-compressed GLB files at these paths to replace the
 * temporary sculpted procedural geometry without altering the scroll timeline.
 */
export const REQUIRED_GLB_ASSETS = {
  wholeCoconut: '/models/coconut-whole.glb',
  huskSegments: '/models/husk-segments.glb', // 6 named peel meshes (husk_0..husk_5)
  innerCoconut: '/models/coconut-inner.glb',
  cocoPeatBlock: '/models/coco-peat-block.glb', // optional morph target: compressed
} as const;

export interface JourneyStage {
  id: number;
  range: [number, number];
  eyebrow: string;
  heading: string;
  body: string;
  showCtas: boolean;
}

export const JOURNEY_STAGES: JourneyStage[] = [
  {
    id: 1,
    range: [0, 0.15],
    eyebrow: 'SSS Coir · Pollachi, Tamil Nadu, India',
    heading: 'Rooted in Nature. Connected to the World.',
    body: 'Discover coconut coir solutions for international business requirements.',
    showCtas: true,
  },
  {
    id: 2,
    range: [0.15, 0.35],
    eyebrow: 'Stage 02 · Husk Separation',
    heading: 'From Nature.',
    body: 'Each mature coconut yields thick, fibrous outer husk surrounding the hard brown inner shell.',
    showCtas: false,
  },
  {
    id: 3,
    range: [0.35, 0.55],
    eyebrow: 'Stage 03 · Fibre Extraction',
    heading: 'Natural Coir Fibre.',
    body: 'Separated husks open into thousands of fine, resilient golden-brown strands and airy pith.',
    showCtas: false,
  },
  {
    id: 4,
    range: [0.55, 0.75],
    eyebrow: 'Stage 04 · Coco Peat Processing',
    heading: 'From Husk to Coco Peat.',
    body: 'Long fibres are screened away, concentrating fine moisture-retaining coco peat particles.',
    showCtas: false,
  },
  {
    id: 5,
    range: [0.75, 0.9],
    eyebrow: 'Stage 05 · Compression',
    heading: 'Shaped for Global Business.',
    body: 'Conditioned particles are compressed under pressure into dense, uniform export-ready blocks.',
    showCtas: false,
  },
  {
    id: 6,
    range: [0.9, 1.01],
    eyebrow: 'Stage 06 · Export Format',
    heading: 'Ready for Worldwide Supply.',
    body: 'Prepared to buyer specification in Pollachi, Tamil Nadu, India for commercial importers and distributors.',
    showCtas: true,
  },
];

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function getStageIndex(progress: number): number {
  for (let i = 0; i < JOURNEY_STAGES.length; i++) {
    const [a, b] = JOURNEY_STAGES[i].range;
    if (progress >= a && progress < b) return i;
  }
  return JOURNEY_STAGES.length - 1;
}

/**
 * Computes an authentic 3-lobed ovoid mature coconut displacement
 * (tapered base, gently ridged triangular cross-section, rounded apex).
 */
function deformCoconutPoint(
  v: THREE.Vector3,
  radius: number,
  heightScale: number,
  lobeStrength: number
) {
  const len = v.length() || 1;
  const nx = v.x / len;
  const ny = v.y / len;
  const nz = v.z / len;

  const theta = Math.atan2(nz, nx);
  const absY = Math.abs(ny);
  const triRidge = Math.cos(theta * 3) * lobeStrength * Math.pow(1 - absY * absY, 0.9);
  // Smooth continuous ovoid taper (zero equatorial seam)
  const taper = 1 - ny * 0.065 - ny * ny * 0.055;
  const microWave =
    Math.sin(theta * 7 + ny * 4.5) * 0.008 + Math.cos(ny * 11 + theta * 2) * 0.006;

  const r = radius * (taper + triRidge + microWave);
  v.set(nx * r, ny * radius * heightScale, nz * r);
}

/**
 * Generates 6 natural curved outer husk peel wedges matching the whole coconut
 * silhouette so they fit tightly closed at Stage 1 and peel smoothly outward in Stage 2.
 */
export function createHuskSegmentGeometry(
  segmentIndex: number,
  totalSegments = 6
): THREE.BufferGeometry {
  const arc = (Math.PI * 2) / totalSegments;
  const phiStart = segmentIndex * arc;
  const phiLength = arc + 0.02;

  const geom = new THREE.SphereGeometry(
    0.92,
    24,
    36,
    phiStart,
    phiLength,
    0.015,
    Math.PI - 0.03
  );

  const pos = geom.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    deformCoconutPoint(v, 0.92, 1.18, 0.052);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geom.computeVertexNormals();
  return geom;
}

/**
 * Sculpted inner hard brown coconut shell (smaller, subtler 3-lobe contour).
 */
export function createInnerCoconutGeometry(): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(0.62, 40, 40);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    deformCoconutPoint(v, 0.62, 1.12, 0.038);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geom.computeVertexNormals();
  return geom;
}

/**
 * Procedural PBR maps for outer rough fibrous coconut husk.
 */
export function createOuterHuskTextures() {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#7E5431');
  grad.addColorStop(0.45, '#5E3D22');
  grad.addColorStop(1, '#3D2614');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#7D7D7D';
  bCtx.fillRect(0, 0, size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#D8D8D8';
  rCtx.fillRect(0, 0, size, size);

  // Subtle green-brown organic base tone near apex
  const topTint = ctx.createLinearGradient(0, 0, 0, size * 0.25);
  topTint.addColorStop(0, 'rgba(92,108,68,0.28)');
  topTint.addColorStop(1, 'rgba(92,108,68,0)');
  ctx.fillStyle = topTint;
  ctx.fillRect(0, 0, size, size * 0.25);

  // Thousands of subtle organic longitudinal husk striations + cross-grain mottling
  for (let i = 0; i < 1900; i++) {
    const x = Math.random() * size;
    const w = 0.5 + Math.random() * 1.4;
    const alpha = 0.05 + Math.random() * 0.14;
    ctx.strokeStyle =
      Math.random() > 0.44
        ? `rgba(196,154,96,${alpha})`
        : `rgba(30,17,7,${alpha})`;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(
      x + (Math.random() - 0.5) * 26,
      size * 0.33,
      x + (Math.random() - 0.5) * 26,
      size * 0.66,
      x + (Math.random() - 0.5) * 18,
      size
    );
    ctx.stroke();

    const g = Math.floor(75 + Math.random() * 130);
    bCtx.strokeStyle = `rgb(${g},${g},${g})`;
    bCtx.lineWidth = w;
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.lineTo(x + (Math.random() - 0.5) * 14, size);
    bCtx.stroke();

    const rg = Math.floor(190 + Math.random() * 55);
    rCtx.strokeStyle = `rgb(${rg},${rg},${rg})`;
    rCtx.lineWidth = w;
    rCtx.beginPath();
    rCtx.moveTo(x, 0);
    rCtx.lineTo(x, size);
    rCtx.stroke();
  }

  // Organic dappled husk weathering patches
  for (let i = 0; i < 140; i++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    const pr = 14 + Math.random() * 44;
    const pGrad = ctx.createRadialGradient(px, py, 2, px, py, pr);
    const dark = Math.random() > 0.35;
    pGrad.addColorStop(0, dark ? 'rgba(38,22,10,0.22)' : 'rgba(130,92,50,0.16)');
    pGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft natural speckles & weathering
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = `rgba(34,20,10,${0.08 + Math.random() * 0.16})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 1.8, 3.2);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap, roughnessMap };
}

/**
 * Procedural PBR maps for inner hard brown coconut shell (endocarp).
 */
export function createInnerShellTextures() {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;
  ctx.fillStyle = '#4A2B15';
  ctx.fillRect(0, 0, size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1200; i++) {
    const x = Math.random() * size;
    ctx.strokeStyle =
      Math.random() > 0.5 ? 'rgba(130,80,44,0.18)' : 'rgba(22,12,5,0.22)';
    ctx.lineWidth = 0.6 + Math.random() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (Math.random() - 0.5) * 20, size);
    ctx.stroke();

    const g = Math.floor(80 + Math.random() * 110);
    bCtx.strokeStyle = `rgb(${g},${g},${g})`;
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.lineTo(x + (Math.random() - 0.5) * 16, size);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);

  return { map, bumpMap };
}

/**
 * High-detail procedural PBR maps for compressed rectangular coco peat block.
 */
export function createCompressedBlockTextures() {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;
  ctx.fillStyle = '#53351D';
  ctx.fillRect(0, 0, size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#757575';
  bCtx.fillRect(0, 0, size, size);

  // Horizontal compression layers
  for (let y = 0; y < size; y += 4) {
    ctx.fillStyle =
      Math.random() > 0.5 ? 'rgba(28,16,8,0.25)' : 'rgba(138,94,54,0.14)';
    ctx.fillRect(0, y, size, 1.6 + Math.random() * 2);
    const g = Math.floor(65 + Math.random() * 120);
    bCtx.fillStyle = `rgb(${g},${g},${g})`;
    bCtx.fillRect(0, y, size, 2);
  }

  // Dense fine coco pith granules + golden fibre flecks
  for (let i = 0; i < 8500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 0.5 + Math.random() * 1.9;
    const roll = Math.random();
    if (roll < 0.14) ctx.fillStyle = 'rgba(212,180,120,0.44)';
    else if (roll < 0.55) ctx.fillStyle = 'rgba(30,17,9,0.52)';
    else ctx.fillStyle = 'rgba(128,85,54,0.42)';
    ctx.fillRect(x, y, r, r * 0.72);

    const g = Math.floor(40 + Math.random() * 195);
    bCtx.fillStyle = `rgb(${g},${g},${g})`;
    bCtx.fillRect(x, y, r, r);
  }

  // Short pressed hair strands across surface
  for (let i = 0; i < 520; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const ang = (Math.random() - 0.5) * 0.7;
    const len = 8 + Math.random() * 22;
    ctx.strokeStyle = 'rgba(202,162,104,0.28)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}
