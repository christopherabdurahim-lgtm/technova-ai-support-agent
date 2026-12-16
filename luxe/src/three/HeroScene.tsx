"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Float } from "@react-three/drei";
import { Bottle } from "./Bottle";
import { Particles, Smoke, StudioEnvironment } from "./Studio";
import type { BottleStyle } from "@/lib/types";

const HERO_BOTTLE: BottleStyle = { shape: "tall", glass: "#f1e2c4", liquid: "#c9913f", cap: "facet", capColor: "#c8a86b", capMetal: true };
const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 4);

function Rig({ pointer, quality }: { pointer: React.RefObject<{ x: number; y: number }>; quality: "high" | "low" }) {
  const group = useRef<THREE.Group>(null);
  const spot = useRef<THREE.SpotLight>(null);
  const start = useRef<number | null>(null);
  const spin = useRef(0);
  const { camera, size } = useThree();
  const narrow = size.width < 768;

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    if (start.current === null) start.current = t;
    const k = easeOut((t - start.current) / 2.6);
    const p = pointer.current!;
    spin.current += dt * 0.22;
    if (group.current) {
      group.current.position.y = THREE.MathUtils.lerp(-2.6, narrow ? 0.35 : -0.1, k);
      const s = THREE.MathUtils.lerp(0.7, narrow ? 0.82 : 1, k);
      group.current.scale.setScalar(s);
      group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, spin.current + p.x * 0.9 - (1 - k) * 2.2, 0.06);
      group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, p.y * -0.18, 0.05);
    }
    // Camera dolly-in on entrance, then subtle parallax.
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, p.x * 0.35, 0.04);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, 0.3 + p.y * 0.25, 0.04);
    camera.position.z = THREE.MathUtils.lerp(11, narrow ? 9.6 : 8.4, k);
    camera.lookAt(0, 0.35, 0);
    // Lighting responds to the pointer.
    if (spot.current) {
      spot.current.position.x = THREE.MathUtils.lerp(spot.current.position.x, p.x * 4, 0.05);
      spot.current.position.y = THREE.MathUtils.lerp(spot.current.position.y, 3 + p.y * 2, 0.05);
    }
  });

  return (
    <>
      <spotLight ref={spot} position={[0, 3, 4]} angle={0.5} penumbra={1} intensity={28} color="#ffe6bd" decay={2} />
      <pointLight position={[-3, 1, -2]} intensity={14} color="#8a1f33" decay={2} />
      <pointLight position={[3, -0.5, -1.5]} intensity={10} color="#d8b07a" decay={2} />
      <group ref={group} position={[0, -2.6, 0]}>
        <Float speed={1.2} rotationIntensity={0.08} floatIntensity={0.35} floatingRange={[-0.06, 0.06]}>
          <Bottle style={HERO_BOTTLE} quality={quality} />
        </Float>
      </group>
    </>
  );
}

export default function HeroScene({ quality, onReady, active = true }: { quality: "high" | "low"; onReady?: () => void; active?: boolean }) {
  const pointer = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    const orient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      pointer.current.x = THREE.MathUtils.clamp(e.gamma / 30, -1, 1);
      pointer.current.y = THREE.MathUtils.clamp((e.beta - 45) / -30, -1, 1);
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("deviceorientation", orient, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("deviceorientation", orient);
    };
  }, []);

  const high = quality === "high";
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={high ? [1, 1.75] : [1, 1.25]}
      gl={{ antialias: high, alpha: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      camera={{ position: [0, 0.3, 9.5], fov: 30, near: 0.1, far: 50 }}
      onCreated={() => requestAnimationFrame(() => requestAnimationFrame(() => onReady?.()))}
      style={{ position: "absolute", inset: 0 }}
    >
      <StudioEnvironment />
      <ambientLight intensity={0.15} />
      <Smoke color="#a87845" opacity={high ? 0.42 : 0.3} position={[0, 0.4, -2.2]} scale={11} seed={0} />
      {high && <Smoke color="#6d1a2b" opacity={0.32} position={[1.5, -0.6, -1.4]} scale={8} seed={7.3} />}
      <Smoke color="#d9b98a" opacity={high ? 0.16 : 0.1} position={[-1.2, -1.2, 0.8]} scale={6} seed={3.1} />
      <Particles count={high ? 700 : 220} pointer={pointer} />
      <Rig pointer={pointer} quality={quality} />
      <ContactShadows position={[0, -1.0, 0]} opacity={0.75} scale={6} blur={2.6} far={2.5} resolution={high ? 512 : 256} color="#000000" />
    </Canvas>
  );
}
