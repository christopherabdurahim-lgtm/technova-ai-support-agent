"use client";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import { Bottle } from "./Bottle";
import { Particles, StudioEnvironment } from "./Studio";
import type { BottleStyle } from "@/lib/types";

export default function ProductViewer({ style, quality, label }: { style: BottleStyle; quality: "high" | "low"; label: string }) {
  const high = quality === "high";
  return (
    <Canvas
      dpr={high ? [1, 1.75] : [1, 1.25]}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }}
      camera={{ position: [0, 0.35, 6.2], fov: 30 }}
      style={{ position: "absolute", inset: 0, touchAction: "pan-y" }}
    >
      <StudioEnvironment />
      <spotLight position={[2, 4, 4]} angle={0.5} penumbra={1} intensity={24} color="#ffe6bd" decay={2} />
      <pointLight position={[-3, 1, -2]} intensity={10} color="#8a1f33" decay={2} />
      <group position={[0, -0.25, 0]}>
        <Bottle style={style} quality={quality} label={label} sub="LUXÉ · SELECTION" />
      </group>
      {high && <Particles count={160} />}
      <ContactShadows position={[0, -1.2, 0]} opacity={0.7} scale={5} blur={2.4} far={2} resolution={256} />
      <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={1.2} minPolarAngle={Math.PI / 3} maxPolarAngle={Math.PI / 1.8} enableDamping />
    </Canvas>
  );
}
