"use client";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";

export type LookItem = { slug: string; name: string; image: string };

const R = 4.2;
const W = 1.55;
const H = 1.94;

function bentPlane() {
  const g = new THREE.PlaneGeometry(W, H, 32, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const a = x / R;
    pos.setX(i, Math.sin(a) * R);
    pos.setZ(i, Math.cos(a) * R - R);
  }
  g.computeVertexNormals();
  return g;
}

function Card({ item, angle, onSelect, geometry }: { item: LookItem; angle: number; onSelect: (slug: string) => void; geometry: THREE.BufferGeometry }) {
  const tex = useTexture(item.image);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const ref = useRef<THREE.Mesh>(null);
  const [hover, setHover] = useState(false);
  useFrame((_, dt) => {
    if (!ref.current) return;
    const s = THREE.MathUtils.damp(ref.current.scale.x, hover ? 1.08 : 1, 6, dt);
    ref.current.scale.setScalar(s);
    const m = ref.current.material as THREE.MeshStandardMaterial;
    m.emissiveIntensity = THREE.MathUtils.damp(m.emissiveIntensity, hover ? 0.25 : 0, 6, dt);
  });
  return (
    <group rotation={[0, angle, 0]}>
      <mesh
        ref={ref}
        geometry={geometry}
        position={[0, 0, R]}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = "pointer"; }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = ""; }}
        onClick={(e) => { e.stopPropagation(); onSelect(item.slug); }}
      >
        <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.55} metalness={0.05} emissive="#9b5cff" emissiveIntensity={0} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Ring({ items, progress, onSelect }: { items: LookItem[]; progress: React.RefObject<number>; onSelect: (slug: string) => void }) {
  const group = useRef<THREE.Group>(null);
  const geometry = useMemo(bentPlane, []);
  useFrame((state, dt) => {
    if (!group.current) return;
    const target = -(progress.current ?? 0) * Math.PI * 2 * ((items.length - 1) / items.length);
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, target + state.pointer.x * 0.08, 3.5, dt);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, 0.06 + state.pointer.y * -0.04, 3, dt);
    state.camera.position.z = THREE.MathUtils.damp(state.camera.position.z, 9.2 - Math.sin((progress.current ?? 0) * Math.PI) * 1.2, 2.5, dt);
    state.camera.lookAt(0, 0, 0);
  });
  return (
    <group ref={group}>
      {items.map((it, i) => (
        <Card key={it.slug} item={it} angle={(i / items.length) * Math.PI * 2} onSelect={onSelect} geometry={geometry} />
      ))}
    </group>
  );
}

export default function LookbookScene({ items, progress, active, onSelect, quality }: {
  items: LookItem[]; progress: React.RefObject<number>; active: boolean; onSelect: (slug: string) => void; quality: "full" | "lite";
}) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={quality === "full" ? [1, 1.75] : [1, 1.25]}
      camera={{ position: [0, 0, 9.2], fov: 40 }}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={1.6} />
      <pointLight position={[0, 3, 8]} intensity={40} color="#ffffff" />
      <pointLight position={[-6, -2, 2]} intensity={60} color="#9b5cff" />
      <fog attach="fog" args={["#07060a", 8, 15]} />
      <Ring items={items} progress={progress} onSelect={onSelect} />
    </Canvas>
  );
}
