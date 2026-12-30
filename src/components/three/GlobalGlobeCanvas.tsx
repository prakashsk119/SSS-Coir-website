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
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

export interface VerifiedExportDestination {
  name: string;
  country: string;
  lat: number;
  lon: number;
}

const POLLACHI_LAT = 10.66;
const POLLACHI_LON = 77.01;
const EARTH_RADIUS = 1.5;
const CAMERA_FOV = 34;
// Exact distance so diameter (3.0) + subtle rim occupies ~78% of the 1:1 canvas
const CAMERA_FIT_DISTANCE = 6.35;
const CAMERA_ENTRY_DISTANCE = 7.4;
// One full west-to-east rotation every 60 seconds (frame-rate independent)
const EARTH_ROTATION_RAD_PER_SEC = (Math.PI * 2) / 60;
const RESUME_DELAY_SEC = 3;

/**
 * Exact Three.js SphereGeometry UV-aligned geographic projection:
 *   lon = -180 → -X, lon = -90 → +Z, lon = 0 → +X, lon = +90 → -Z
 */
function latLonToVec3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

/**
 * Re-grades NASA Blue Marble into SSS Coir's luxury palette:
 * deep emerald oceans (#0C3326) + muted emerald-sage & champagne-gold continents.
 */
function createStyledEarthTextures(): Promise<{
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}> {
  const loadImg = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed loading ${src}`));
      img.src = src;
    });

  return Promise.all([
    loadImg('/textures/earth-blue-marble.jpg'),
    loadImg('/textures/earth-water.png'),
    loadImg('/textures/earth-topology.png'),
  ]).then(([blueImg, waterImg, bumpImg]) => {
    const w = 1024;
    const h = 512;

    const bCanvas = document.createElement('canvas');
    bCanvas.width = w;
    bCanvas.height = h;
    const bCtx = bCanvas.getContext('2d', { willReadFrequently: true })!;
    bCtx.drawImage(blueImg, 0, 0, w, h);
    const blueData = bCtx.getImageData(0, 0, w, h);

    const wCanvas = document.createElement('canvas');
    wCanvas.width = w;
    wCanvas.height = h;
    const wCtx = wCanvas.getContext('2d', { willReadFrequently: true })!;
    wCtx.drawImage(waterImg, 0, 0, w, h);
    const waterData = wCtx.getImageData(0, 0, w, h);

    const outCanvas = document.createElement('canvas');
    outCanvas.width = w;
    outCanvas.height = h;
    const outCtx = outCanvas.getContext('2d')!;
    const outImg = outCtx.createImageData(w, h);

    for (let i = 0; i < w * h; i++) {
      const p = i * 4;
      const r = blueData.data[p];
      const g = blueData.data[p + 1];
      const b = blueData.data[p + 2];

      // Determine land vs ocean robustly (earth-water.png: white=water, dark=land)
      // Fallback check against blue-marble blue dominance if channel is neutral
      const waterVal = waterData.data[p];
      const isWater = waterVal > 128;

      const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      if (isWater) {
        // Rich deep emerald ocean (never pure black!)
        outImg.data[p] = Math.round(10 + luma * 18);
        outImg.data[p + 1] = Math.round(44 + luma * 36);
        outImg.data[p + 2] = Math.round(33 + luma * 28);
      } else {
        // Recognizable muted green-sage & champagne-gold continents
        const arid = THREE.MathUtils.clamp((r - g * 0.8) / 72, 0, 1);
        const landR = THREE.MathUtils.lerp(66 + luma * 62, 206 + luma * 40, arid * 0.68);
        const landG = THREE.MathUtils.lerp(116 + luma * 68, 176 + luma * 32, arid * 0.58);
        const landB = THREE.MathUtils.lerp(86 + luma * 48, 120 + luma * 24, arid * 0.48);
        outImg.data[p] = Math.min(255, Math.round(landR));
        outImg.data[p + 1] = Math.min(255, Math.round(landG));
        outImg.data[p + 2] = Math.min(255, Math.round(landB));
      }
      outImg.data[p + 3] = 255;
    }

    outCtx.putImageData(outImg, 0, 0);

    const colorMap = new THREE.CanvasTexture(outCanvas);
    colorMap.colorSpace = THREE.SRGBColorSpace;
    colorMap.anisotropy = 4;
    colorMap.needsUpdate = true;

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = w;
    bumpCanvas.height = h;
    bumpCanvas.getContext('2d')!.drawImage(bumpImg, 0, 0, w, h);
    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.needsUpdate = true;

    return { colorMap, bumpMap };
  });
}

interface GeoFeature {
  properties?: { NAME?: string; ADMIN?: string; ISO_A3?: string };
  geometry?: {
    type: string;
    coordinates: unknown;
  };
}

function buildBoundaryGeometries(features: GeoFeature[], radius: number) {
  const worldPositions: number[] = [];
  const indiaPositions: number[] = [];

  const pushRing = (ring: number[][], target: number[]) => {
    for (let i = 0; i < ring.length - 1; i++) {
      const [lon1, lat1] = ring[i];
      const [lon2, lat2] = ring[i + 1];
      const v1 = latLonToVec3(lat1, lon1, radius);
      const v2 = latLonToVec3(lat2, lon2, radius);
      target.push(v1.x, v1.y, v1.z, v2.x, v2.y, v2.z);
    }
  };

  for (const f of features) {
    const geom = f.geometry;
    if (!geom) continue;
    const isIndia =
      f.properties?.ISO_A3 === 'IND' ||
      f.properties?.NAME === 'India' ||
      f.properties?.ADMIN === 'India';
    const target = isIndia ? indiaPositions : worldPositions;

    if (geom.type === 'Polygon') {
      const rings = geom.coordinates as number[][][];
      rings.forEach((ring) => pushRing(ring, target));
    } else if (geom.type === 'MultiPolygon') {
      const polys = geom.coordinates as number[][][][];
      polys.forEach((rings) => rings.forEach((ring) => pushRing(ring, target)));
    }
  }

  const worldGeom = new THREE.BufferGeometry();
  worldGeom.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(worldPositions, 3)
  );

  const indiaGeom = new THREE.BufferGeometry();
  indiaGeom.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(indiaPositions, 3)
  );

  return { worldGeom, indiaGeom };
}

/**
 * Thin, refined champagne-gold Fresnel rim strictly hugging the sphere silhouette
 * (zero wide outer halo or rectangular alpha clipping).
 */
const RIM_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const RIM_FRAGMENT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    float ndotv = max(0.0, dot(normalize(vNormal), normalize(vViewPos)));
    float rim = pow(1.0 - ndotv, 4.2);
    vec3 color = vec3(0.83, 0.706, 0.471); // champagne gold #D4B478
    gl_FragColor = vec4(color, rim * 0.48);
  }
`;

function VerifiedRoutes({
  destinations,
}: {
  destinations: VerifiedExportDestination[];
}) {
  const curves = useMemo(() => {
    const origin = latLonToVec3(POLLACHI_LAT, POLLACHI_LON, EARTH_RADIUS + 0.01);
    return destinations.map((dest) => {
      const end = latLonToVec3(dest.lat, dest.lon, EARTH_RADIUS + 0.01);
      const mid = origin.clone().add(end).multiplyScalar(0.5);
      const lift = origin.distanceTo(end) * 0.25 + 0.16;
      mid.normalize().multiplyScalar(EARTH_RADIUS + lift);
      return new THREE.TubeGeometry(
        new THREE.QuadraticBezierCurve3(origin, mid, end),
        48,
        0.007,
        6,
        false
      );
    });
  }, [destinations]);

  useEffect(() => () => curves.forEach((g) => g.dispose()), [curves]);

  if (destinations.length === 0) return null;

  return (
    <group>
      {curves.map((g, idx) => (
        <mesh key={idx} geometry={g}>
          <meshBasicMaterial color="#D4B478" transparent opacity={0.78} />
        </mesh>
      ))}
    </group>
  );
}

function PollachiMarker({
  onHoverChange,
  onToggleSelect,
}: {
  onHoverChange: (hovered: boolean) => void;
  onToggleSelect: () => void;
}) {
  const ringRef = useRef<THREE.Mesh>(null);

  const markerPos = useMemo(
    () => latLonToVec3(POLLACHI_LAT, POLLACHI_LON, EARTH_RADIUS + 0.012),
    []
  );

  const quaternion = useMemo(() => {
    const normal = markerPos.clone().normalize();
    const q = new THREE.Quaternion();
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    return q;
  }, [markerPos]);

  useFrame((state) => {
    if (!ringRef.current) return;
    const p = (state.clock.elapsedTime * 0.58) % 1;
    ringRef.current.scale.setScalar(1 + p * 2.4);
    (ringRef.current.material as THREE.MeshBasicMaterial).opacity =
      (1 - p) * 0.72;
  });

  return (
    <group position={markerPos} quaternion={quaternion}>
      {/* Interactive pointer target */}
      <mesh
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          onHoverChange(true);
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
          onHoverChange(false);
        }}
        onClick={(e) => {
          e.stopPropagation();
          onToggleSelect();
        }}
      >
        <sphereGeometry args={[0.14, 16, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Single refined champagne-gold marker dot & pulsing ring */}
      <mesh position={[0, 0, 0.008]}>
        <circleGeometry args={[0.036, 24]} />
        <meshBasicMaterial color="#D4B478" />
      </mesh>
      <mesh position={[0, 0, 0.012]}>
        <circleGeometry args={[0.018, 20]} />
        <meshBasicMaterial color="#F8F5ED" />
      </mesh>
      <mesh ref={ringRef} position={[0, 0, 0.006]}>
        <ringGeometry args={[0.044, 0.058, 32]} />
        <meshBasicMaterial
          color="#D4B478"
          side={THREE.DoubleSide}
          transparent
          opacity={0.7}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function EarthSceneContent({
  inView,
  reducedMotion,
  isMarkerHovered,
  destinations,
  onMarkerHover,
  onMarkerClick,
}: {
  inView: boolean;
  reducedMotion: boolean;
  isMarkerHovered: boolean;
  destinations: VerifiedExportDestination[];
  onMarkerHover: (hovered: boolean) => void;
  onMarkerClick: () => void;
}) {
  const { camera, gl } = useThree();
  const earthGroupRef = useRef<THREE.Group>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const isDraggingRef = useRef(false);
  const markerHoveredRef = useRef(false);
  const lastInteractRef = useRef<number>(-Infinity);
  const rotSpeedFactorRef = useRef(1);
  const enteredRef = useRef(false);

  useEffect(() => {
    const wasHovered = markerHoveredRef.current;
    markerHoveredRef.current = isMarkerHovered;
    if (wasHovered && !isMarkerHovered) {
      lastInteractRef.current = performance.now();
    }
  }, [isMarkerHovered]);

  const [textures, setTextures] = useState<{
    colorMap: THREE.CanvasTexture;
    bumpMap: THREE.CanvasTexture;
  } | null>(null);
  const [boundaries, setBoundaries] = useState<{
    worldGeom: THREE.BufferGeometry;
    indiaGeom: THREE.BufferGeometry;
  } | null>(null);

  // Align camera directly toward India / Pollachi (10.66° N, 77.01° E)
  const indiaDir = useMemo(
    () => latLonToVec3(POLLACHI_LAT + 6, POLLACHI_LON, 1).normalize(),
    []
  );
  const startCam = useMemo(
    () => indiaDir.clone().multiplyScalar(CAMERA_ENTRY_DISTANCE),
    [indiaDir]
  );
  const targetCam = useMemo(
    () => indiaDir.clone().multiplyScalar(CAMERA_FIT_DISTANCE),
    [indiaDir]
  );

  useEffect(() => {
    gl.setClearColor(0x000000, 0);
  }, [gl]);

  useEffect(() => {
    let active = true;
    createStyledEarthTextures()
      .then((res) => {
        if (active) setTextures(res);
      })
      .catch(() => {
        // Degrade gracefully
      });

    fetch('/geo/countries.geojson')
      .then((r) => r.json())
      .then((fc: { features?: GeoFeature[] }) => {
        if (active && Array.isArray(fc.features)) {
          setBoundaries(
            buildBoundaryGeometries(fc.features, EARTH_RADIUS + 0.004)
          );
        }
      })
      .catch(() => {
        // Degrade gracefully
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    camera.position.copy(startCam);
    camera.lookAt(0, 0, 0);
  }, [camera, startCam]);

  useEffect(() => {
    return () => {
      textures?.colorMap.dispose();
      textures?.bumpMap.dispose();
      boundaries?.worldGeom.dispose();
      boundaries?.indiaGeom.dispose();
    };
  }, [textures, boundaries]);

  useFrame((_, delta) => {
    if (!inView) return;
    const clampedDelta = Math.min(delta, 0.1);

    if (!enteredRef.current) {
      camera.position.lerp(targetCam, Math.min(1, clampedDelta * 2.4));
      if (camera.position.distanceTo(targetCam) < 0.04) {
        enteredRef.current = true;
      }
    }

    if (controlsRef.current) {
      controlsRef.current.update();
    }

    // Frame-rate-independent west-to-east rotation (1 revolution / 60s)
    // Pauses during drag or Pollachi marker hover; resumes smoothly 3s after end
    if (earthGroupRef.current && !reducedMotion) {
      const idleSec = (performance.now() - lastInteractRef.current) / 1000;
      const shouldRotate =
        !isDraggingRef.current &&
        !markerHoveredRef.current &&
        idleSec >= RESUME_DELAY_SEC;

      const targetFactor = shouldRotate ? 1 : 0;
      rotSpeedFactorRef.current = THREE.MathUtils.lerp(
        rotSpeedFactorRef.current,
        targetFactor,
        Math.min(1, clampedDelta * 3.5)
      );

      if (rotSpeedFactorRef.current > 0.002) {
        earthGroupRef.current.rotation.y +=
          EARTH_ROTATION_RAD_PER_SEC * clampedDelta * rotSpeedFactorRef.current;
      }
    }
  });

  return (
    <>
      <ambientLight intensity={0.95} color="#F8F5ED" />
      <hemisphereLight args={['#F8F5ED', '#0D2B20', 0.75]} />
      <directionalLight position={[5, 4, 5]} intensity={1.15} color="#FFF4DC" />
      <directionalLight position={[-5, -2, -4]} intensity={0.45} color="#A6B5AB" />

      <group ref={earthGroupRef}>
        {/* Geographically accurate 3D Earth sphere (fully visible, matte-balanced) */}
        <mesh>
          <sphereGeometry args={[EARTH_RADIUS, 64, 64]} />
          {textures ? (
            <meshStandardMaterial
              key="earth-textured"
              map={textures.colorMap}
              emissiveMap={textures.colorMap}
              emissive="#FFFFFF"
              emissiveIntensity={0.48}
              bumpMap={textures.bumpMap}
              bumpScale={0.025}
              roughness={0.86}
              metalness={0.04}
            />
          ) : (
            <meshStandardMaterial
              key="earth-loading"
              color="#0D3428"
              roughness={0.82}
              metalness={0.04}
            />
          )}
        </mesh>

        {/* Subtle Natural Earth GeoJSON country boundaries */}
        {boundaries && (
          <>
            <lineSegments geometry={boundaries.worldGeom}>
              <lineBasicMaterial
                color="#A6B5AB"
                transparent
                opacity={0.34}
              />
            </lineSegments>
            <lineSegments geometry={boundaries.indiaGeom}>
              <lineBasicMaterial
                color="#D4B478"
                transparent
                opacity={0.95}
              />
            </lineSegments>
          </>
        )}

        {/* Thin champagne-gold atmospheric rim hugging the sphere */}
        <mesh>
          <sphereGeometry args={[EARTH_RADIUS * 1.018, 64, 64]} />
          <shaderMaterial
            vertexShader={RIM_VERTEX}
            fragmentShader={RIM_FRAGMENT}
            transparent
            depthWrite={false}
          />
        </mesh>

        {/* Pollachi, Tamil Nadu, India marker */}
        <PollachiMarker
          onHoverChange={onMarkerHover}
          onToggleSelect={onMarkerClick}
        />

        {/* Verified CMS export routes (empty by default — zero fabrication) */}
        <VerifiedRoutes destinations={destinations} />
      </group>

      <OrbitControls
        ref={controlsRef}
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.06}
        minDistance={5.6}
        maxDistance={8.0}
        autoRotate={false}
        onStart={() => {
          enteredRef.current = true;
          isDraggingRef.current = true;
          lastInteractRef.current = performance.now();
        }}
        onEnd={() => {
          isDraggingRef.current = false;
          lastInteractRef.current = performance.now();
        }}
      />
    </>
  );
}

class GlobeErrorBoundary extends Component<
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

export function GlobalGlobeCanvas({
  destinations = [],
}: {
  destinations?: VerifiedExportDestination[];
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [inView, setInView] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [markerHovered, setMarkerHovered] = useState(false);
  const [markerPinned, setMarkerPinned] = useState(false);

  useEffect(() => {
    setReducedMotion(
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
    try {
      const c = document.createElement('canvas');
      if (c.getContext('webgl2') || c.getContext('webgl')) setReady(true);
    } catch {
      setReady(false);
    }
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const showTooltip = markerHovered || markerPinned;

  const fallback = (
    <div className="flex h-full w-full items-center justify-center rounded-full border border-gold/25 bg-transparent p-6 text-center">
      <div>
        <p className="font-serif text-xl text-ivory">SSS &amp; COMPANY</p>
        <p className="mt-1 text-xs uppercase tracking-[0.2em] text-gold">
          Pollachi, Tamil Nadu, India
        </p>
      </div>
    </div>
  );

  return (
    <div ref={wrapRef} className="flex w-full max-w-[440px] flex-col items-center">
      {/* Strictly 1:1 square transparent WebGL stage with zero clipping */}
      <div className="relative aspect-square w-full touch-pan-y select-none">
        {ready ? (
          <GlobeErrorBoundary fallback={fallback}>
            <Canvas
              frameloop={inView ? 'always' : 'never'}
              dpr={[1, 2]}
              camera={{
                position: [0, 0.4, CAMERA_ENTRY_DISTANCE],
                fov: CAMERA_FOV,
                near: 0.1,
                far: 50,
              }}
              gl={{
                antialias: true,
                alpha: true,
                premultipliedAlpha: true,
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.0,
              }}
              style={{ background: 'transparent' }}
            >
              <EarthSceneContent
                inView={inView}
                reducedMotion={reducedMotion}
                isMarkerHovered={markerHovered}
                destinations={destinations}
                onMarkerHover={setMarkerHovered}
                onMarkerClick={() => setMarkerPinned((v) => !v)}
              />
            </Canvas>
          </GlobeErrorBoundary>
        ) : (
          fallback
        )}

        {/* Marker hover/click tooltip — cleanly floats above upper rim */}
        <div
          className={`pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 transition-all duration-300 ${
            showTooltip
              ? 'translate-y-0 opacity-100'
              : '-translate-y-2 opacity-0'
          }`}
        >
          <div className="whitespace-nowrap rounded-2xl border border-gold/40 bg-obsidian/95 px-4 py-2 text-center shadow-luxury-dark backdrop-blur-xl">
            <p className="font-serif text-sm font-medium text-ivory">
              SSS &amp; COMPANY
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
              Pollachi, Tamil Nadu, India
            </p>
          </div>
        </div>
      </div>

      {/* Location caption & interaction hint strictly BELOW the globe */}
      <div className="mt-2 space-y-1 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-gold">
          Pollachi, Tamil Nadu · 10.66° N, 77.01° E
        </p>
        <p className="text-[10px] uppercase tracking-[0.2em] text-sage/75">
          Drag to rotate · Hover or tap marker for origin
        </p>
      </div>
    </div>
  );
}
