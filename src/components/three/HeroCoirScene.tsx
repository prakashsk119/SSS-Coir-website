'use client';

import {
  Component,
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
  Float,
  Lightformer,
  OrbitControls,
  RoundedBox,
} from '@react-three/drei';
import * as THREE from 'three';

function createHuskTextures() {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#8A5A34');
  grad.addColorStop(0.5, '#6A4123');
  grad.addColorStop(1, '#442815');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#7E7E7E';
  bCtx.fillRect(0, 0, size, size);

  // Fine natural coconut husk fibre striations
  for (let i = 0; i < 1100; i++) {
    const x = Math.random() * size;
    const width = 0.4 + Math.random() * 1.4;
    const alpha = 0.1 + Math.random() * 0.24;
    const shade =
      Math.random() > 0.42
        ? `rgba(212,180,120,${alpha})`
        : `rgba(38,20,9,${alpha})`;
    ctx.strokeStyle = shade;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(
      x + (Math.random() - 0.5) * 14,
      size * 0.33,
      x + (Math.random() - 0.5) * 14,
      size * 0.66,
      x + (Math.random() - 0.5) * 10,
      size
    );
    ctx.stroke();

    const gray = Math.floor(65 + Math.random() * 155);
    bCtx.strokeStyle = `rgb(${gray},${gray},${gray})`;
    bCtx.lineWidth = width;
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.lineTo(x + (Math.random() - 0.5) * 7, size);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

function createPeatTextures() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#56361D';
  ctx.fillRect(0, 0, size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 5) {
    ctx.fillStyle =
      Math.random() > 0.5 ? 'rgba(34,20,10,0.24)' : 'rgba(130,85,48,0.16)';
    ctx.fillRect(0, y, size, 1.8 + Math.random() * 2.4);
    const g = Math.floor(85 + Math.random() * 90);
    bCtx.fillStyle = `rgb(${g},${g},${g})`;
    bCtx.fillRect(0, y, size, 2);
  }

  for (let i = 0; i < 5200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 0.5 + Math.random() * 1.9;
    const roll = Math.random();
    if (roll < 0.14) ctx.fillStyle = 'rgba(212,180,120,0.42)';
    else if (roll < 0.56) ctx.fillStyle = 'rgba(36,20,10,0.48)';
    else ctx.fillStyle = 'rgba(128,85,54,0.42)';
    ctx.fillRect(x, y, r, r * 0.72);

    const g = Math.floor(45 + Math.random() * 180);
    bCtx.fillStyle = `rgb(${g},${g},${g})`;
    bCtx.fillRect(x, y, r, r);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

function FloatingCoirParticles({
  scrollProgress,
}: {
  scrollProgress: React.MutableRefObject<number>;
}) {
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const count = 90;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 6.5;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 4.2;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 4.0;
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y += delta * (0.04 + scrollProgress.current * 0.08);
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.028}
        color="#D4B478"
        transparent
        opacity={0.45}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

function CoirFibres({
  scrollProgress,
}: {
  scrollProgress: React.MutableRefObject<number>;
}) {
  const groupRef = useRef<THREE.Group>(null);

  // Delicate, fine natural coir fibre strands
  const strands = useMemo(() => {
    const items: { geometry: THREE.TubeGeometry; color: string }[] = [];
    const palette = ['#D4B478', '#B68959', '#94663C', '#DFC696', '#7A4F2B'];
    for (let i = 0; i < 42; i++) {
      const angle = (i / 42) * Math.PI * 2;
      const radius = 0.98 + (i % 5) * 0.14;
      const yOffset = ((i % 7) - 3) * 0.11;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(
          Math.cos(angle) * radius * 0.88,
          yOffset + 0.12,
          Math.sin(angle) * radius * 0.78
        ),
        new THREE.Vector3(
          Math.cos(angle + 0.55) * (radius + 0.28),
          yOffset + 0.36 * Math.sin(i * 1.3),
          Math.sin(angle + 0.55) * (radius + 0.22)
        ),
        new THREE.Vector3(
          Math.cos(angle + 1.18) * (radius + 0.08),
          yOffset - 0.15,
          Math.sin(angle + 1.18) * (radius + 0.15)
        ),
      ]);
      const geometry = new THREE.TubeGeometry(
        curve,
        24,
        0.0045 + (i % 3) * 0.0022,
        5,
        false
      );
      items.push({ geometry, color: palette[i % palette.length] });
    }
    return items;
  }, []);

  useEffect(() => {
    return () => {
      strands.forEach((s) => s.geometry.dispose());
    };
  }, [strands]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const p = scrollProgress.current;
    groupRef.current.rotation.y += delta * (0.1 + p * 0.35);
    const targetScale = 1 + Math.sin(p * Math.PI) * 0.28;
    groupRef.current.scale.setScalar(
      THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, 0.06)
    );
    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      0.08 + Math.sin(state.clock.elapsedTime * 0.55) * 0.05,
      0.05
    );
  });

  return (
    <group ref={groupRef}>
      {strands.map((s, idx) => (
        <mesh key={idx} geometry={s.geometry}>
          <meshStandardMaterial
            color={s.color}
            roughness={0.76}
            metalness={0.05}
          />
        </mesh>
      ))}
    </group>
  );
}

function ScrollCameraRig({
  scrollProgress,
}: {
  scrollProgress: React.MutableRefObject<number>;
}) {
  const { camera } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    const p = THREE.MathUtils.clamp(scrollProgress.current, 0, 1);
    const targetX = 0.25 - p * 0.45 + state.pointer.x * 0.28;
    const targetY = 0.35 + p * 0.32 - state.pointer.y * 0.16;
    const targetZ = 5.2 - Math.sin(p * Math.PI) * 0.85;
    target.set(targetX, targetY, targetZ);
    camera.position.lerp(target, 0.055);
    camera.lookAt(0, -0.05, 0);
  });

  return null;
}

function HeroComposition({
  scrollProgress,
}: {
  scrollProgress: React.MutableRefObject<number>;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const coconutRef = useRef<THREE.Group>(null);
  const huskLeftRef = useRef<THREE.Mesh>(null);
  const huskRightRef = useRef<THREE.Mesh>(null);
  const blockRef = useRef<THREE.Group>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);

  const huskTex = useMemo(() => createHuskTextures(), []);
  const peatTex = useMemo(() => createPeatTextures(), []);

  useEffect(() => {
    return () => {
      huskTex.map.dispose();
      huskTex.bumpMap.dispose();
      peatTex.map.dispose();
      peatTex.bumpMap.dispose();
    };
  }, [huskTex, peatTex]);

  useFrame((state, delta) => {
    const p = THREE.MathUtils.clamp(scrollProgress.current, 0, 1);

    if (rootRef.current) {
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        state.pointer.x * 0.22,
        0.04
      );
      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        rootRef.current.rotation.x,
        -state.pointer.y * 0.12,
        0.04
      );
    }

    if (keyLightRef.current) {
      keyLightRef.current.intensity = THREE.MathUtils.lerp(
        keyLightRef.current.intensity,
        2.3 + Math.sin(p * Math.PI) * 0.7,
        0.05
      );
    }

    // Coconut rotates smoothly and glides backward on scroll
    if (coconutRef.current) {
      coconutRef.current.position.x = THREE.MathUtils.lerp(
        coconutRef.current.position.x,
        -0.78 - p * 0.95,
        0.06
      );
      coconutRef.current.position.y = THREE.MathUtils.lerp(
        coconutRef.current.position.y,
        0.24 + p * 0.22,
        0.06
      );
      coconutRef.current.position.z = THREE.MathUtils.lerp(
        coconutRef.current.position.z,
        0.2 - p * 1.15,
        0.06
      );
      coconutRef.current.rotation.y += delta * 0.18;
    }

    // Husk halves open gracefully to reveal fibre transformation
    if (huskLeftRef.current) {
      huskLeftRef.current.position.x = THREE.MathUtils.lerp(
        huskLeftRef.current.position.x,
        -1.45 - p * 0.65,
        0.06
      );
      huskLeftRef.current.rotation.z = THREE.MathUtils.lerp(
        huskLeftRef.current.rotation.z,
        0.5 + p * 0.65,
        0.06
      );
    }
    if (huskRightRef.current) {
      huskRightRef.current.position.x = THREE.MathUtils.lerp(
        huskRightRef.current.position.x,
        0.3 + p * 1.05,
        0.06
      );
      huskRightRef.current.rotation.z = THREE.MathUtils.lerp(
        huskRightRef.current.rotation.z,
        -0.5 - p * 0.6,
        0.06
      );
    }

    // Compressed coco peat block glides forward into hero spotlight
    if (blockRef.current) {
      blockRef.current.position.x = THREE.MathUtils.lerp(
        blockRef.current.position.x,
        1.08 - p * 1.05,
        0.06
      );
      blockRef.current.position.y = THREE.MathUtils.lerp(
        blockRef.current.position.y,
        -0.38 + p * 0.36,
        0.06
      );
      blockRef.current.position.z = THREE.MathUtils.lerp(
        blockRef.current.position.z,
        -0.3 + p * 1.05,
        0.06
      );
      blockRef.current.rotation.y = THREE.MathUtils.lerp(
        blockRef.current.rotation.y,
        -0.5 + p * 0.38,
        0.06
      );
      const scale = 0.94 + p * 0.24;
      blockRef.current.scale.setScalar(
        THREE.MathUtils.lerp(blockRef.current.scale.x, scale, 0.06)
      );
    }
  });

  return (
    <>
      <directionalLight
        ref={keyLightRef}
        position={[4.5, 6, 4.5]}
        intensity={2.4}
        color="#FFF2D6"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
      />
      <group ref={rootRef} position={[0, -0.05, 0]}>
        <FloatingCoirParticles scrollProgress={scrollProgress} />
        <CoirFibres scrollProgress={scrollProgress} />

        {/* Whole Natural Coconut */}
        <Float speed={1.4} rotationIntensity={0.2} floatIntensity={0.3}>
          <group ref={coconutRef} position={[-0.78, 0.24, 0.2]}>
            <mesh castShadow receiveShadow scale={[0.96, 1.15, 0.93]}>
              <sphereGeometry args={[0.76, 48, 48]} />
              <meshStandardMaterial
                map={huskTex.map}
                bumpMap={huskTex.bumpMap}
                bumpScale={0.055}
                roughness={0.86}
                metalness={0.02}
              />
            </mesh>
            <mesh position={[0, 0.88, 0]} castShadow>
              <cylinderGeometry args={[0.08, 0.16, 0.13, 16]} />
              <meshStandardMaterial color="#4A3219" roughness={0.92} />
            </mesh>
          </group>
        </Float>

        {/* Split Coconut Husk Shell Left */}
        <Float speed={1.15} rotationIntensity={0.16} floatIntensity={0.24}>
          <mesh
            ref={huskLeftRef}
            position={[-1.45, -0.52, -0.35]}
            rotation={[0.35, 0.4, 0.5]}
            castShadow
            receiveShadow
          >
            <sphereGeometry args={[0.6, 36, 28, 0, Math.PI, 0, Math.PI * 0.84]} />
            <meshStandardMaterial
              map={huskTex.map}
              bumpMap={huskTex.bumpMap}
              bumpScale={0.04}
              roughness={0.88}
              side={THREE.DoubleSide}
            />
          </mesh>
        </Float>

        {/* Split Coconut Husk Shell Right */}
        <Float speed={1.25} rotationIntensity={0.18} floatIntensity={0.26}>
          <mesh
            ref={huskRightRef}
            position={[0.3, 0.7, -0.68]}
            rotation={[-0.25, -0.9, -0.5]}
            castShadow
            receiveShadow
          >
            <sphereGeometry args={[0.54, 36, 28, 0, Math.PI, 0, Math.PI * 0.82]} />
            <meshStandardMaterial
              map={huskTex.map}
              bumpMap={huskTex.bumpMap}
              bumpScale={0.04}
              roughness={0.88}
              side={THREE.DoubleSide}
            />
          </mesh>
        </Float>

        {/* Compressed Coco Peat Block */}
        <Float speed={1.05} rotationIntensity={0.11} floatIntensity={0.2}>
          <group
            ref={blockRef}
            position={[1.08, -0.38, -0.3]}
            rotation={[0.16, -0.5, 0.04]}
          >
            <RoundedBox
              args={[1.5, 0.66, 1.08]}
              radius={0.055}
              smoothness={4}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial
                map={peatTex.map}
                bumpMap={peatTex.bumpMap}
                bumpScale={0.065}
                roughness={0.94}
                metalness={0.02}
              />
            </RoundedBox>
            <RoundedBox
              args={[0.09, 0.68, 1.1]}
              radius={0.015}
              smoothness={2}
              position={[0.26, 0, 0]}
            >
              <meshStandardMaterial
                color="#D4B478"
                roughness={0.34}
                metalness={0.58}
              />
            </RoundedBox>
            <RoundedBox
              args={[0.09, 0.68, 1.1]}
              radius={0.015}
              smoothness={2}
              position={[-0.26, 0, 0]}
            >
              <meshStandardMaterial
                color="#102E23"
                roughness={0.52}
                metalness={0.2}
              />
            </RoundedBox>
          </group>
        </Float>

        <ContactShadows
          position={[0, -1.62, 0]}
          opacity={0.45}
          scale={8.5}
          blur={2.8}
          far={4.4}
          color="#04100C"
        />
      </group>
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

function SceneFallback() {
  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/about-natural-texture.jpg"
        alt="Natural coconut coir husk fibres"
        className="h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-obsidian/80 via-obsidian/20 to-transparent" />
    </div>
  );
}

export function HeroCoirScene({
  scrollProgress,
}: {
  scrollProgress: React.MutableRefObject<number>;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (gl) setReady(true);
    } catch {
      setReady(false);
    }
  }, []);

  // Pause rendering work when hero leaves viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (!ready) return <SceneFallback />;

  return (
    <SceneErrorBoundary fallback={<SceneFallback />}>
      <div ref={containerRef} className="h-full w-full">
        <Canvas
          frameloop={inView ? 'always' : 'never'}
          shadows
          dpr={[1, 2]}
          camera={{ position: [0.25, 0.35, 5.2], fov: 38 }}
          gl={{
            antialias: true,
            alpha: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
        >
          <hemisphereLight args={['#F8F5ED', '#071A14', 0.9]} />
          <directionalLight
            position={[-5, 2.5, -3]}
            intensity={1.1}
            color="#A6B5AB"
          />
          <pointLight
            position={[0.5, -1.5, 3]}
            intensity={0.95}
            color="#D4B478"
          />

          <Environment resolution={256} frames={1}>
            <Lightformer
              form="ring"
              intensity={1.8}
              color="#FFF4DA"
              position={[0, 5, 2]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={10}
            />
            <Lightformer
              form="rect"
              intensity={1.4}
              color="#D4B478"
              position={[6, 2, 2]}
              rotation={[0, -Math.PI / 2, 0]}
              scale={[8, 4, 1]}
            />
            <Lightformer
              form="rect"
              intensity={0.9}
              color="#A6B5AB"
              position={[-6, 1, -2]}
              rotation={[0, Math.PI / 2, 0]}
              scale={[8, 6, 1]}
            />
          </Environment>

          <ScrollCameraRig scrollProgress={scrollProgress} />
          <HeroComposition scrollProgress={scrollProgress} />

          <OrbitControls
            enableZoom={false}
            enablePan={false}
            maxPolarAngle={Math.PI * 0.62}
            minPolarAngle={Math.PI * 0.34}
          />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
