'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

function latLonToVec3(lat: number, lon: number, radius: number) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function GlobeMesh() {
  const groupRef = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.Mesh>(null);

  // Pollachi, Tamil Nadu, India coordinates (10.66° N, 77.01° E)
  const pollachi = useMemo(() => latLonToVec3(10.66, 77.01, 1.53), []);

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.14;
    }
    if (pulseRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 2.4) * 0.32;
      pulseRef.current.scale.setScalar(s);
    }
  });

  return (
    <group ref={groupRef} rotation={[0.18, -2.55, 0.08]}>
      {/* Deep emerald glass globe core */}
      <mesh>
        <sphereGeometry args={[1.48, 48, 48]} />
        <meshStandardMaterial
          color="#0A221A"
          roughness={0.75}
          metalness={0.25}
          transparent
          opacity={0.92}
        />
      </mesh>
      {/* Subtle geographic wireframe lattice */}
      <mesh>
        <sphereGeometry args={[1.5, 28, 20]} />
        <meshBasicMaterial
          color="#D4B478"
          wireframe
          transparent
          opacity={0.18}
        />
      </mesh>
      {/* Pollachi origin marker */}
      <mesh position={pollachi}>
        <sphereGeometry args={[0.048, 16, 16]} />
        <meshBasicMaterial color="#D4B478" />
      </mesh>
      <mesh ref={pulseRef} position={pollachi}>
        <sphereGeometry args={[0.09, 16, 16]} />
        <meshBasicMaterial color="#D4B478" transparent opacity={0.28} />
      </mesh>
    </group>
  );
}

export function GlobalGlobeCanvas() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [inView, setInView] = useState(false);

  useEffect(() => {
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

  return (
    <div ref={wrapRef} className="relative aspect-square w-full max-w-[420px]">
      {ready ? (
        <Canvas
          frameloop={inView ? 'always' : 'never'}
          dpr={[1, 1.5]}
          camera={{ position: [0, 0.3, 4.1], fov: 38 }}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={0.9} />
          <directionalLight position={[4, 4, 4]} intensity={1.8} color="#FFF2D6" />
          <GlobeMesh />
          <OrbitControls enableZoom={false} enablePan={false} />
        </Canvas>
      ) : (
        <div className="flex h-full w-full items-center justify-center rounded-full border border-gold/25 bg-obsidian/60">
          <span className="text-xs uppercase tracking-[0.26em] text-gold">
            Pollachi · 10.66° N, 77.01° E
          </span>
        </div>
      )}
    </div>
  );
}
