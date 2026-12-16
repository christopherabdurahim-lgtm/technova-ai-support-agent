"use client";
import { useEffect } from "react";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { Bottle, DEFAULT_BOTTLE } from "./Bottle";
import { StudioEnvironment } from "./Studio";
import type { BottleStyle } from "@/lib/types";

declare global {
  interface Window { __renderShot?: () => string }
}

function Exporter() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    window.__renderShot = () => {
      gl.render(scene, camera);
      return gl.domElement.toDataURL("image/webp", 0.86);
    };
  }, [gl, scene, camera]);
  return null;
}

/** Off-screen studio used by scripts/render-bottles.mjs to produce product imagery. */
export default function RenderStage({ style = DEFAULT_BOTTLE, angle = 0, label = "LUXÉ" }: { style?: BottleStyle; angle?: number; label?: string }) {
  const rotations = [-0.32, 0.55, Math.PI / 2 - 0.12];
  return (
    <Canvas
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping }}
      dpr={1}
      camera={{ position: [0, 0.5, 6.4], fov: 30 }}
      style={{ width: 800, height: 1000 }}
      onCreated={({ camera }) => camera.lookAt(0, 0.1, 0)}
    >
      <StudioEnvironment />
      <spotLight position={[2.5, 4, 4]} angle={0.5} penumbra={1} intensity={26} color="#ffe6bd" decay={2} />
      <pointLight position={[-3, 1, -2]} intensity={12} color="#8a1f33" decay={2} />
      <pointLight position={[3, -0.5, -1.5]} intensity={8} color="#d8b07a" decay={2} />
      <group position={[0, -0.2, 0]} rotation={[0, rotations[angle % 3], 0]}>
        <Bottle style={style} quality="high" label={label} sub="LUXÉ · SELECTION" />
      </group>
      <ContactShadows position={[0, -1.12, 0]} opacity={0.65} scale={5} blur={2.2} far={2} resolution={512} frames={1} />
      <Exporter />
    </Canvas>
  );
}
