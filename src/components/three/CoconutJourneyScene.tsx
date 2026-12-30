'use client';

import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Lightformer,
  RoundedBox,
  useGLTF,
} from '@react-three/drei';
import * as THREE from 'three';
import {
  createCompressedBlockTextures,
  REQUIRED_GLB_ASSETS,
  smoothstep,
} from './coconutAssets';
import { loadCutoutTexture } from './photoCutout';

interface ModelAvailability {
  wholeCoconut: boolean;
  huskSegments: boolean;
  innerCoconut: boolean;
  cocoPeatBlock: boolean;
}

interface CutoutAsset {
  texture: THREE.CanvasTexture;
  aspect: number;
}

// -----------------------------------------------------------------------------
// Custom GPU Shader for Coco Peat Particle Morph (Loose → Swirl → Block Shape)
// -----------------------------------------------------------------------------
const PEAT_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aMidPos;
  attribute vec3 aBlockPos;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aSeed;

  uniform float uTime;
  uniform float uReveal;
  uniform float uGather;
  uniform float uCompress;
  uniform float uSolidFade;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = mix(position, aMidPos, uGather);

    float swirlAmt = (1.0 - uCompress) * 0.085;
    p.x += sin(uTime * 0.8 + aSeed * 18.0) * swirlAmt;
    p.y += cos(uTime * 0.65 + aSeed * 14.0) * swirlAmt;
    p.z += sin(uTime * 0.72 + aSeed * 22.0) * swirlAmt;

    p = mix(p, aBlockPos, uCompress);

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = aSize * uPixelRatio * (18.0 / max(1.0, -mvPosition.z));

    vColor = aColor;
    vAlpha = uReveal * (1.0 - uSolidFade * 0.92);
  }
`;

const PEAT_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c);
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.08, d);
    gl_FragColor = vec4(vColor, soft * vAlpha);
  }
`;

// -----------------------------------------------------------------------------
// Real Uploaded Coconut Photography Cutout Stage (Stages 1 → 3)
// Seamless alpha-keyed real photos inside the persistent 3D canvas!
// -----------------------------------------------------------------------------
function RealPhotoTransformationLayers({
  progressRef,
  suppressCoconut,
}: {
  progressRef: React.MutableRefObject<number>;
  suppressCoconut: boolean;
}) {
  const [assets, setAssets] = useState<{
    green?: CutoutAsset;
    inner?: CutoutAsset;
    husks?: CutoutAsset;
    fibre?: CutoutAsset;
  }>({});

  const greenRef = useRef<THREE.Mesh>(null);
  const husksLeftRef = useRef<THREE.Mesh>(null);
  const husksRightRef = useRef<THREE.Mesh>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const fibreRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    let active = true;
    const loaded: THREE.CanvasTexture[] = [];

    Promise.all([
      loadCutoutTexture('/images/real/coconut-green.jpg', {
        minLuma: 218,
        maxSpread: 32,
        cropBottomFraction: 0.06,
        featherPasses: 2,
      }),
      loadCutoutTexture('/images/real/coconut-inner-eyes.jpg', {
        minLuma: 222,
        maxSpread: 30,
        featherPasses: 2,
      }),
      loadCutoutTexture('/images/real/husk-peels.jpg', {
        minLuma: 182,
        maxSpread: 28,
        featherPasses: 2,
      }),
      loadCutoutTexture('/images/real/coir-fibre-raw.jpg', {
        minLuma: 212,
        maxSpread: 30,
        featherPasses: 2,
      }),
    ])
      .then(([green, inner, husks, fibre]) => {
        if (!active) {
          [green, inner, husks, fibre].forEach((a) => a.texture.dispose());
          return;
        }
        loaded.push(green.texture, inner.texture, husks.texture, fibre.texture);
        setAssets({ green, inner, husks, fibre });
      })
      .catch(() => {
        // Silently degrade if an image fails to load
      });

    return () => {
      active = false;
      loaded.forEach((t) => t.dispose());
    };
  }, []);

  useFrame((state) => {
    const p = progressRef.current;
    const t = state.clock.elapsedTime;
    const px = state.pointer.x;
    const py = state.pointer.y;

    // Stage 1: Real green mature coconut (0% → 22%)
    if (greenRef.current && assets.green && !suppressCoconut) {
      const fadeOut = 1 - smoothstep(0.14, 0.28, p);
      const scale = 1 + smoothstep(0.1, 0.26, p) * 0.14;
      greenRef.current.visible = fadeOut > 0.01;
      greenRef.current.position.set(
        px * 0.14,
        Math.sin(t * 0.85) * 0.06 + py * 0.08,
        0.15 - smoothstep(0.12, 0.28, p) * 0.55
      );
      greenRef.current.rotation.set(
        py * -0.06,
        px * 0.14,
        Math.sin(t * 0.45) * 0.03 + smoothstep(0.1, 0.28, p) * 0.12
      );
      greenRef.current.scale.setScalar(scale);
      (greenRef.current.material as THREE.MeshBasicMaterial).opacity = fadeOut;
    }

    // Stage 2: Real husk peels parting outward left & right (14% → 46%)
    const huskIn = smoothstep(0.14, 0.24, p);
    const huskOut = 1 - smoothstep(0.36, 0.5, p);
    const huskOpacity = huskIn * huskOut;
    const peelSpread = smoothstep(0.18, 0.44, p) * 1.15;

    if (husksLeftRef.current && !suppressCoconut) {
      husksLeftRef.current.visible = huskOpacity > 0.01;
      husksLeftRef.current.position.set(-0.62 - peelSpread, -0.05 + Math.sin(t * 0.7) * 0.04, -0.25);
      husksLeftRef.current.rotation.set(0.04, 0.12 + px * 0.1, 0.14 + peelSpread * 0.16);
      (husksLeftRef.current.material as THREE.MeshBasicMaterial).opacity = huskOpacity * 0.94;
    }
    if (husksRightRef.current && !suppressCoconut) {
      husksRightRef.current.visible = huskOpacity > 0.01;
      husksRightRef.current.position.set(0.62 + peelSpread, 0.05 + Math.cos(t * 0.75) * 0.04, -0.25);
      husksRightRef.current.rotation.set(-0.04, -0.12 + px * 0.1, -0.14 - peelSpread * 0.16);
      (husksRightRef.current.material as THREE.MeshBasicMaterial).opacity = huskOpacity * 0.94;
    }

    // Stage 2 → 3: Real inner brown coconut with 3 germination eyes (14% → 50%)
    if (innerRef.current && assets.inner && !suppressCoconut) {
      const fadeIn = smoothstep(0.14, 0.25, p);
      const fadeOut = 1 - smoothstep(0.36, 0.52, p);
      const opacity = fadeIn * fadeOut;
      const exitT = smoothstep(0.34, 0.52, p);
      innerRef.current.visible = opacity > 0.01;
      innerRef.current.position.set(
        px * 0.12 - exitT * 1.4,
        Math.sin(t * 0.9) * 0.05 + exitT * 0.45,
        0.1 - exitT * 0.9
      );
      innerRef.current.rotation.set(
        py * -0.05,
        px * 0.16,
        -0.06 + smoothstep(0.14, 0.42, p) * 0.14
      );
      innerRef.current.scale.setScalar(0.92 + smoothstep(0.15, 0.3, p) * 0.1 - exitT * 0.22);
      (innerRef.current.material as THREE.MeshBasicMaterial).opacity = opacity;
    }

    // Stage 3: Real golden-brown raw coconut coir fibres (30% → 62%)
    if (fibreRef.current && assets.fibre) {
      const fadeIn = smoothstep(0.29, 0.42, p);
      const fadeOut = 1 - smoothstep(0.52, 0.68, p);
      const opacity = fadeIn * fadeOut;
      const zoom = 0.88 + smoothstep(0.3, 0.62, p) * 0.28;
      fibreRef.current.visible = opacity > 0.01;
      fibreRef.current.position.set(
        px * 0.16,
        Math.sin(t * 0.7) * 0.05 + py * 0.08,
        0.02
      );
      fibreRef.current.rotation.set(0, px * 0.12, Math.sin(t * 0.35) * 0.04 + (p - 0.45) * 0.25);
      fibreRef.current.scale.setScalar(zoom);
      (fibreRef.current.material as THREE.MeshBasicMaterial).opacity = opacity * 0.92;
    }
  });

  const greenH = 2.65;
  const innerH = 2.35;
  const huskH = 2.25;
  const fibreH = 2.75;

  return (
    <group>
      {assets.green && !suppressCoconut && (
        <mesh ref={greenRef}>
          <planeGeometry args={[greenH * assets.green.aspect, greenH]} />
          <meshBasicMaterial
            map={assets.green.texture}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}

      {assets.husks && !suppressCoconut && (
        <>
          <mesh ref={husksLeftRef} visible={false}>
            <planeGeometry args={[huskH * assets.husks.aspect * 0.72, huskH]} />
            <meshBasicMaterial
              map={assets.husks.texture}
              transparent
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh ref={husksRightRef} visible={false}>
            <planeGeometry args={[huskH * assets.husks.aspect * 0.72, huskH]} />
            <meshBasicMaterial
              map={assets.husks.texture}
              transparent
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </>
      )}

      {assets.inner && !suppressCoconut && (
        <mesh ref={innerRef} visible={false}>
          <planeGeometry args={[innerH * assets.inner.aspect, innerH]} />
          <meshBasicMaterial
            map={assets.inner.texture}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}

      {assets.fibre && (
        <mesh ref={fibreRef} visible={false}>
          <planeGeometry args={[fibreH * assets.fibre.aspect, fibreH]} />
          <meshBasicMaterial
            map={assets.fibre.texture}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}

// -----------------------------------------------------------------------------
// Optional Real GLB Model Support (auto-activates if placed in public/models/)
// -----------------------------------------------------------------------------
function normalizeSceneToRadius(source: THREE.Object3D, targetSize: number) {
  const clone = source.clone(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const scale = targetSize / maxDim;

  const wrapper = new THREE.Group();
  clone.position.sub(center);
  clone.scale.setScalar(scale);

  clone.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });

  wrapper.add(clone);
  return wrapper;
}

function GlbOptionalModel({
  url,
  progressRef,
  mode,
}: {
  url: string;
  progressRef: React.MutableRefObject<number>;
  mode: 'coconut' | 'block';
}) {
  const { scene } = useGLTF(url);
  const ref = useRef<THREE.Group>(null);
  const normalized = useMemo(
    () => normalizeSceneToRadius(scene, mode === 'coconut' ? 2.2 : 2.0),
    [scene, mode]
  );

  useFrame((state, delta) => {
    if (!ref.current) return;
    const p = progressRef.current;
    if (mode === 'coconut') {
      ref.current.visible = p < 0.36;
      ref.current.rotation.y += delta * 0.16;
    } else {
      const blockIn = smoothstep(0.78, 0.92, p);
      const spinPhase = smoothstep(0.88, 1.0, p);
      ref.current.visible = blockIn > 0.01;
      ref.current.rotation.y =
        -0.5 + spinPhase * Math.PI * 2 + (spinPhase >= 0.99 ? state.clock.elapsedTime * 0.18 : 0);
    }
  });

  return (
    <group ref={ref}>
      <primitive object={normalized} />
    </group>
  );
}

// -----------------------------------------------------------------------------
// GPU Coco Peat Particle Cloud & Fine Coir Fibre Strands (Stages 3–5)
// -----------------------------------------------------------------------------
function CocoPeatParticleField({
  progressRef,
  count,
}: {
  progressRef: React.MutableRefObject<number>;
  count: number;
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    const startPos = new Float32Array(count * 3);
    const midPos = new Float32Array(count * 3);
    const blockPos = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);

    const palette = [
      new THREE.Color('#6D4526'),
      new THREE.Color('#805536'),
      new THREE.Color('#4B2F18'),
      new THREE.Color('#A07148'),
      new THREE.Color('#D4B478'),
    ];

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r0 = 0.68 + Math.random() * 0.35;
      startPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r0;
      startPos[i * 3 + 1] = Math.cos(phi) * r0 * 1.15;
      startPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r0;

      const r1 = Math.pow(Math.random(), 0.55) * 1.28;
      const t1 = Math.random() * Math.PI * 2;
      const p1 = Math.acos(2 * Math.random() - 1);
      midPos[i * 3] = Math.sin(p1) * Math.cos(t1) * r1 * 1.08;
      midPos[i * 3 + 1] = Math.cos(p1) * r1 * 0.85;
      midPos[i * 3 + 2] = Math.sin(p1) * Math.sin(t1) * r1 * 0.92;

      blockPos[i * 3] = (Math.random() - 0.5) * 1.72;
      blockPos[i * 3 + 1] = (Math.random() - 0.5) * 0.74;
      blockPos[i * 3 + 2] = (Math.random() - 0.5) * 1.24;

      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      sizes[i] = 1.6 + Math.random() * 3.1;
      seeds[i] = Math.random();
    }

    geom.setAttribute('position', new THREE.BufferAttribute(startPos, 3));
    geom.setAttribute('aMidPos', new THREE.BufferAttribute(midPos, 3));
    geom.setAttribute('aBlockPos', new THREE.BufferAttribute(blockPos, 3));
    geom.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    return geom;
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uGather: { value: 0 },
      uCompress: { value: 0 },
      uSolidFade: { value: 0 },
      uPixelRatio: {
        value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1,
      },
    }),
    []
  );

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state) => {
    if (!matRef.current) return;
    const p = progressRef.current;
    matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    matRef.current.uniforms.uReveal.value = smoothstep(0.42, 0.58, p);
    matRef.current.uniforms.uGather.value = smoothstep(0.48, 0.72, p);
    matRef.current.uniforms.uCompress.value = smoothstep(0.74, 0.9, p);
    matRef.current.uniforms.uSolidFade.value = smoothstep(0.84, 0.94, p);
  });

  return (
    <points geometry={geometry}>
      <shaderMaterial
        ref={matRef}
        vertexShader={PEAT_VERTEX_SHADER}
        fragmentShader={PEAT_FRAGMENT_SHADER}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </points>
  );
}

function FineCoirFibreField({
  progressRef,
  strandCount,
}: {
  progressRef: React.MutableRefObject<number>;
  strandCount: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const matRef = useRef<THREE.LineBasicMaterial>(null);

  const geometry = useMemo(() => {
    const segsPerStrand = 4;
    const totalVerts = strandCount * segsPerStrand * 2;
    const positions = new Float32Array(totalVerts * 3);
    const colors = new Float32Array(totalVerts * 3);

    const palette = [
      new THREE.Color('#D4B478'),
      new THREE.Color('#BA8E5B'),
      new THREE.Color('#97683D'),
      new THREE.Color('#E0C89A'),
    ];

    let ptr = 0;
    for (let i = 0; i < strandCount; i++) {
      const baseAngle = Math.random() * Math.PI * 2;
      const basePhi = Math.acos(2 * Math.random() - 1);
      const rStart = 0.72 + Math.random() * 0.28;
      const len = 0.45 + Math.random() * 0.75;
      const curl = (Math.random() - 0.5) * 0.9;
      const c = palette[i % palette.length];

      let px = Math.sin(basePhi) * Math.cos(baseAngle) * rStart;
      let py = Math.cos(basePhi) * rStart * 1.15;
      let pz = Math.sin(basePhi) * Math.sin(baseAngle) * rStart;

      for (let s = 0; s < segsPerStrand; s++) {
        const t = (s + 1) / segsPerStrand;
        const nx = px + Math.cos(baseAngle + curl * t) * (len / segsPerStrand);
        const ny = py + Math.sin(basePhi + t * 1.4) * (len / segsPerStrand) * 0.7;
        const nz = pz + Math.sin(baseAngle + curl * t) * (len / segsPerStrand);

        positions[ptr * 3] = px;
        positions[ptr * 3 + 1] = py;
        positions[ptr * 3 + 2] = pz;
        colors[ptr * 3] = c.r;
        colors[ptr * 3 + 1] = c.g;
        colors[ptr * 3 + 2] = c.b;
        ptr++;

        positions[ptr * 3] = nx;
        positions[ptr * 3 + 1] = ny;
        positions[ptr * 3 + 2] = nz;
        colors[ptr * 3] = c.r * 0.85;
        colors[ptr * 3 + 1] = c.g * 0.85;
        colors[ptr * 3 + 2] = c.b * 0.85;
        ptr++;

        px = nx;
        py = ny;
        pz = nz;
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geom;
  }, [strandCount]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((_, delta) => {
    if (!groupRef.current || !matRef.current) return;
    const p = progressRef.current;

    const fadeIn = smoothstep(0.32, 0.44, p);
    const fadeOut = 1 - smoothstep(0.56, 0.74, p);
    const opacity = fadeIn * fadeOut * 0.7;
    matRef.current.opacity = opacity;

    const spread = 0.82 + smoothstep(0.34, 0.68, p) * 0.92;
    groupRef.current.scale.setScalar(
      THREE.MathUtils.lerp(groupRef.current.scale.x, spread, 0.08)
    );
    groupRef.current.rotation.y += delta * (0.06 + fadeIn * 0.14);
    groupRef.current.visible = opacity > 0.01;
  });

  return (
    <group ref={groupRef}>
      <lineSegments geometry={geometry}>
        <lineBasicMaterial
          ref={matRef}
          vertexColors
          transparent
          opacity={0}
          depthWrite={false}
        />
      </lineSegments>
    </group>
  );
}

function SolidCocoPeatBlock({
  progressRef,
}: {
  progressRef: React.MutableRefObject<number>;
}) {
  const blockRef = useRef<THREE.Group>(null);
  const blockTex = useMemo(() => createCompressedBlockTextures(), []);

  useEffect(() => {
    return () => {
      blockTex.map.dispose();
      blockTex.bumpMap.dispose();
    };
  }, [blockTex]);

  useFrame((state) => {
    if (!blockRef.current) return;
    const p = progressRef.current;
    const blockIn = smoothstep(0.78, 0.92, p);
    const spinPhase = smoothstep(0.88, 1.0, p);
    blockRef.current.visible = blockIn > 0.01;
    blockRef.current.scale.set(
      1 + (1 - blockIn) * 0.08,
      0.72 + blockIn * 0.28,
      1 + (1 - blockIn) * 0.08
    );
    blockRef.current.rotation.y =
      -0.55 + spinPhase * Math.PI * 2 + (spinPhase >= 0.99 ? state.clock.elapsedTime * 0.18 : 0);
    blockRef.current.rotation.x = 0.16 - spinPhase * 0.06;

    blockRef.current.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (mat) {
          mat.opacity = blockIn;
          mat.transparent = true;
        }
      }
    });
  });

  return (
    <group ref={blockRef} visible={false}>
      <RoundedBox
        args={[1.76, 0.76, 1.28]}
        radius={0.055}
        smoothness={4}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          map={blockTex.map}
          bumpMap={blockTex.bumpMap}
          bumpScale={0.08}
          roughness={0.94}
          metalness={0.02}
          transparent
          opacity={0}
        />
      </RoundedBox>
      <RoundedBox
        args={[0.095, 0.78, 1.3]}
        radius={0.015}
        smoothness={2}
        position={[0.32, 0, 0]}
      >
        <meshStandardMaterial
          color="#D4B478"
          roughness={0.34}
          metalness={0.62}
          transparent
          opacity={0}
        />
      </RoundedBox>
      <RoundedBox
        args={[0.095, 0.78, 1.3]}
        radius={0.015}
        smoothness={2}
        position={[-0.32, 0, 0]}
      >
        <meshStandardMaterial
          color="#102E23"
          roughness={0.5}
          metalness={0.22}
          transparent
          opacity={0}
        />
      </RoundedBox>
    </group>
  );
}

function JourneyRig({
  progressRef,
  isMobile,
  models,
}: {
  progressRef: React.MutableRefObject<number>;
  isMobile: boolean;
  models: ModelAvailability;
}) {
  const { camera } = useThree();
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const camTarget = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);
    const camZ =
      (isMobile ? 5.9 : 4.95) -
      Math.sin(p * Math.PI) * 0.48 -
      smoothstep(0.86, 1.0, p) * 0.22;
    const camX = (isMobile ? 0 : 0.1) + state.pointer.x * 0.2;
    const camY = 0.12 + smoothstep(0.6, 1.0, p) * 0.24 - state.pointer.y * 0.12;
    camTarget.set(camX, camY, camZ);
    camera.position.lerp(camTarget, 0.06);
    camera.lookAt(0, 0, 0);

    if (keyLightRef.current) {
      keyLightRef.current.intensity = THREE.MathUtils.lerp(
        keyLightRef.current.intensity,
        2.35 + smoothstep(0.85, 1.0, p) * 0.85,
        0.05
      );
    }
  });

  const hasCoconutGlb = models.wholeCoconut || models.huskSegments;

  return (
    <>
      <directionalLight
        ref={keyLightRef}
        position={[4.8, 6.2, 4.5]}
        intensity={2.35}
        color="#FFF2D6"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />

      {/* Real Uploaded Coconut Photography (seamless alpha cutouts) */}
      <RealPhotoTransformationLayers
        progressRef={progressRef}
        suppressCoconut={hasCoconutGlb}
      />

      {/* Optional GLB Models if placed in public/models/ */}
      <Suspense fallback={null}>
        {models.wholeCoconut && (
          <GlbOptionalModel
            url={REQUIRED_GLB_ASSETS.wholeCoconut}
            progressRef={progressRef}
            mode="coconut"
          />
        )}
      </Suspense>

      {/* Live Fine GPU Coir Fibre Strands (Stage 3) */}
      <FineCoirFibreField
        progressRef={progressRef}
        strandCount={isMobile ? 420 : 1200}
      />

      {/* Live GPU Coco Peat Particle Morph (Stages 4–5) */}
      <CocoPeatParticleField
        progressRef={progressRef}
        count={isMobile ? 1600 : 4800}
      />

      {/* Finished Compressed Coco Peat Block (Stages 5–6) */}
      <Suspense fallback={null}>
        {models.cocoPeatBlock ? (
          <GlbOptionalModel
            url={REQUIRED_GLB_ASSETS.cocoPeatBlock}
            progressRef={progressRef}
            mode="block"
          />
        ) : (
          <SolidCocoPeatBlock progressRef={progressRef} />
        )}
      </Suspense>

      <ContactShadows
        position={[0, -1.52, 0]}
        opacity={0.48}
        scale={8}
        blur={2.8}
        far={4.2}
        color="#04100C"
      />
    </>
  );
}

class SceneErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function CoconutJourneyScene({
  progressRef,
}: {
  progressRef: React.MutableRefObject<number>;
  onModelsStatus?: (available: ModelAvailability) => void;
}) {
  const [ready, setReady] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [models, setModels] = useState<ModelAvailability>({
    wholeCoconut: false,
    huskSegments: false,
    innerCoconut: false,
    cocoPeatBlock: false,
  });

  useEffect(() => {
    setIsMobile(window.innerWidth < 768);
    try {
      const c = document.createElement('canvas');
      if (c.getContext('webgl2') || c.getContext('webgl')) setReady(true);
    } catch {
      setReady(false);
    }

    fetch('/api/models-status')
      .then((r) => r.json())
      .then((d: { available?: ModelAvailability }) => {
        if (d.available) setModels(d.available);
      })
      .catch(() => {
        // Silently ignore
      });
  }, []);

  const fallback = (
    <div className="flex h-full w-full items-center justify-center p-6">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/real/coconut-green.jpg"
        alt="Mature coconut"
        className="max-h-[420px] rounded-3xl object-contain shadow-luxury-dark"
      />
    </div>
  );

  if (!ready) return fallback;

  return (
    <SceneErrorBoundary fallback={fallback}>
      <div className="h-full w-full">
        <Canvas
          shadows
          dpr={[1, isMobile ? 1.5 : 2]}
          camera={{ position: [0.1, 0.12, isMobile ? 5.9 : 4.95], fov: 36 }}
          gl={{
            antialias: true,
            alpha: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.06,
          }}
        >
          <hemisphereLight args={['#F8F5ED', '#071A14', 0.92]} />
          <directionalLight
            position={[-5, 2.8, -3]}
            intensity={1.15}
            color="#A6B5AB"
          />
          <pointLight
            position={[0.4, -1.6, 3.2]}
            intensity={0.95}
            color="#D4B478"
          />

          <Environment resolution={256} frames={1}>
            <Lightformer
              form="ring"
              intensity={1.9}
              color="#FFF4DA"
              position={[0, 5.5, 2]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={10}
            />
            <Lightformer
              form="rect"
              intensity={1.45}
              color="#D4B478"
              position={[6, 2, 2]}
              rotation={[0, -Math.PI / 2, 0]}
              scale={[8, 4, 1]}
            />
            <Lightformer
              form="rect"
              intensity={0.95}
              color="#A6B5AB"
              position={[-6, 1, -2]}
              rotation={[0, Math.PI / 2, 0]}
              scale={[8, 6, 1]}
            />
          </Environment>

          <JourneyRig
            progressRef={progressRef}
            isMobile={isMobile}
            models={models}
          />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
