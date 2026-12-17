"use client";
import { Suspense, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, PresentationControls, RoundedBox, useTexture } from "@react-three/drei";

/**
 * Image-based 3D presentation: the product photograph is mounted on a lacquered
 * card the shopper can turn and tilt. Used instead of a mesh model, which most
 * fashion catalogues do not have.
 */
function Plate({ image, back, primary }: { image: string; back?: string; primary: string }) {
  const [front, rear] = useTexture([image, back ?? image]);
  [front, rear].forEach((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; });
  const group = useRef<THREE.Group>(null);
  useFrame((state, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.12 * (state.pointer.x === 0 ? 1 : 0.4);
  });
  const w = 2.4, h = 3;
  return (
    <group ref={group}>
      <RoundedBox args={[w + 0.08, h + 0.08, 0.08]} radius={0.04} smoothness={4}>
        <meshPhysicalMaterial color="#120c1c" metalness={0.6} roughness={0.25} clearcoat={1} sheen={1} sheenColor={primary} />
      </RoundedBox>
      <mesh position={[0, 0, 0.042]}>
        <planeGeometry args={[w, h]} />
        <meshPhysicalMaterial map={front} roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.2} />
      </mesh>
      <mesh position={[0, 0, -0.042]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[w, h]} />
        <meshPhysicalMaterial map={rear} roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.2} />
      </mesh>
    </group>
  );
}

export default function ProductViewer({ image, back, primary, accent }: { image: string; back?: string; primary: string; accent: string }) {
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 0, 7.4], fov: 35 }} gl={{ antialias: true, alpha: true }} aria-label="Interactive 3D product view">
      <ambientLight intensity={0.5} />
      <spotLight position={[-4, 4, 5]} angle={0.5} penumbra={1} intensity={60} color={primary} />
      <spotLight position={[4, -1, 4]} angle={0.6} penumbra={1} intensity={30} color={accent} />
      <directionalLight position={[0, 2, 5]} intensity={1.6} />
      <Suspense fallback={null}>
        <PresentationControls global snap={false} rotation={[0, -0.3, 0]} polar={[-0.4, 0.4]} azimuth={[-Infinity, Infinity]} speed={1.6}>
          <Plate image={image} back={back} primary={primary} />
        </PresentationControls>
        <ContactShadows position={[0, -1.85, 0]} opacity={0.6} scale={8} blur={2.6} far={3} color={primary} />
        <Environment resolution={128} frames={1}>
          <Lightformer form="ring" intensity={3} color={primary} position={[-3, 2, 3]} scale={2} />
          <Lightformer form="rect" intensity={2} color="#ffffff" position={[3, 3, 3]} scale={[3, 1, 1]} />
        </Environment>
      </Suspense>
    </Canvas>
  );
}
