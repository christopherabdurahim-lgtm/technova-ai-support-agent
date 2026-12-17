"use client";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Float, Lightformer, Sparkles } from "@react-three/drei";

type Props = { quality: "full" | "lite"; active: boolean; primary: string; accent: string };

/* ── Silk: a high-res plane displaced in the vertex shader, lit physically ── */
function Silk({ quality, primary }: { quality: "full" | "lite"; primary: string }) {
  const mesh = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uMouse: { value: new THREE.Vector2() }, uScroll: { value: 0 } }), []);
  const seg = quality === "full" ? [180, 240] : [90, 120];

  const material = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#120c1c"),
      roughness: 0.38,
      metalness: 0.15,
      sheen: 1,
      sheenColor: new THREE.Color(primary),
      sheenRoughness: 0.32,
      clearcoat: 0.55,
      clearcoatRoughness: 0.35,
      side: THREE.DoubleSide,
    });
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          /* glsl */ `#include <common>
          uniform float uTime; uniform vec2 uMouse; uniform float uScroll;
          float silk(vec2 p) {
            float t = uTime * 0.55;
            float h = sin(p.x * 1.05 + t) * 0.32
                    + sin(p.y * 0.85 - t * 0.8 + p.x * 0.45) * 0.42
                    + sin((p.x + p.y) * 2.2 + t * 1.4) * 0.07
                    + sin(p.y * 3.1 + t * 0.6) * 0.035;
            float d = distance(p, uMouse * vec2(3.0, 4.0));
            h += exp(-d * d * 0.6) * 0.35 * sin(d * 3.0 - uTime * 2.2);
            return h * (1.0 + uScroll * 0.8);
          }`,
        )
        .replace(
          "#include <beginnormal_vertex>",
          /* glsl */ `float e = 0.02;
          float hC = silk(position.xy);
          vec3 tx = vec3(e, 0.0, silk(position.xy + vec2(e, 0.0)) - hC);
          vec3 ty = vec3(0.0, e, silk(position.xy + vec2(0.0, e)) - hC);
          vec3 objectNormal = normalize(cross(tx, ty));
          #ifdef USE_TANGENT
            vec3 objectTangent = vec3( tangent.xyz );
          #endif`,
        )
        .replace("#include <begin_vertex>", "vec3 transformed = vec3(position.xy, position.z + hC);");
    };
    return m;
  }, [primary, uniforms]);

  useFrame((state, dt) => {
    uniforms.uTime.value += Math.min(dt, 0.05);
    uniforms.uMouse.value.lerp(state.pointer, 0.05);
    const scroll = Math.min(1, window.scrollY / window.innerHeight);
    uniforms.uScroll.value = THREE.MathUtils.lerp(uniforms.uScroll.value, scroll, 0.08);
    if (mesh.current) {
      mesh.current.rotation.z = -0.35 + scroll * 0.35;
      mesh.current.rotation.x = -0.55 + state.pointer.y * 0.06;
      mesh.current.rotation.y = state.pointer.x * 0.12;
    }
  });

  return (
    <mesh ref={mesh} position={[0, 0, -1.2]} rotation={[-0.55, 0, -0.35]} material={material}>
      <planeGeometry args={[11, 14, seg[0], seg[1]]} />
    </mesh>
  );
}

/* ── The object: a sculpted signet ring with a faceted violet stone ── */
function Jewel({ quality, primary, accent }: { quality: "full" | "lite"; primary: string; accent: string }) {
  const group = useRef<THREE.Group>(null);
  const target = useRef(new THREE.Euler());
  const { viewport } = useThree();
  const compact = viewport.width < 5;

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const scroll = Math.min(1.4, window.scrollY / window.innerHeight);
    target.current.set(-0.15 + state.pointer.y * 0.5, state.clock.elapsedTime * 0.35 + state.pointer.x * 0.9, 0.15);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, target.current.x, 4, dt);
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, target.current.y, 4, dt);
    g.position.y = THREE.MathUtils.damp(g.position.y, (compact ? 0.42 : 0.3) + scroll * 1.6, 5, dt);
    g.position.x = THREE.MathUtils.damp(g.position.x, (compact ? 0.55 : viewport.width * 0.2) + state.pointer.x * 0.15, 5, dt);
    const s = (compact ? 0.52 : 0.7) * (1 - scroll * 0.25);
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, s, 5, dt));
  });

  return (
    <group ref={group} position={[2, 0.35, 1]}>
      <Float speed={1.6} rotationIntensity={0.25} floatIntensity={0.6}>
        {/* band */}
        <mesh castShadow>
          <torusGeometry args={[0.9, 0.16, quality === "full" ? 64 : 32, quality === "full" ? 160 : 80]} />
          <meshPhysicalMaterial color="#d9cfc1" metalness={1} roughness={0.14} clearcoat={1} clearcoatRoughness={0.1} />
        </mesh>
        {/* bezel */}
        <mesh position={[0, 1.08, 0]}>
          <cylinderGeometry args={[0.36, 0.26, 0.2, 48]} />
          <meshPhysicalMaterial color="#d9cfc1" metalness={1} roughness={0.12} />
        </mesh>
        {/* stone */}
        <mesh position={[0, 1.36, 0]} scale={[1, 0.85, 1]}>
          <octahedronGeometry args={[0.38, 0]} />
          <meshPhysicalMaterial
            color={primary}
            metalness={0}
            roughness={0.02}
            transmission={quality === "full" ? 1 : 0.6}
            thickness={0.8}
            ior={2.2}
            iridescence={1}
            iridescenceIOR={1.6}
            attenuationColor={primary}
            attenuationDistance={0.6}
            emissive={primary}
            emissiveIntensity={0.35}
            flatShading
          />
        </mesh>
        <pointLight position={[0, 1.3, 0.6]} color={accent} intensity={2.2} distance={3} />
      </Float>
    </group>
  );
}

function Rig() {
  useFrame((state, dt) => {
    const scroll = Math.min(1.5, window.scrollY / window.innerHeight);
    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, state.pointer.x * 0.35, 2.5, dt);
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, state.pointer.y * 0.25 - scroll * 0.8, 2.5, dt);
    state.camera.position.z = THREE.MathUtils.damp(state.camera.position.z, 7 + scroll * 2.2, 3, dt);
    state.camera.lookAt(0, -scroll * 0.3, 0);
  });
  return null;
}

export default function HeroScene({ quality, active, primary, accent }: Props) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={quality === "full" ? [1, 1.75] : [1, 1.25]}
      camera={{ position: [0, 0, 7], fov: 38, near: 0.1, far: 50 }}
      gl={{ antialias: quality === "full", alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.1;
      }}
      aria-hidden
    >
      <ambientLight intensity={0.12} />
      <spotLight position={[-6, 5, 5]} angle={0.5} penumbra={1} intensity={120} color={primary} />
      <spotLight position={[6, -3, 4]} angle={0.6} penumbra={1} intensity={70} color={accent} />
      <directionalLight position={[0, 6, 2]} intensity={0.6} color="#ffffff" />
      <Silk quality={quality} primary={primary} />
      <Jewel quality={quality} primary={primary} accent={accent} />
      <Sparkles count={quality === "full" ? 90 : 40} scale={[10, 6, 4]} size={2.2} speed={0.35} opacity={0.6} color={primary} />
      <Environment resolution={quality === "full" ? 256 : 64} frames={1}>
        <Lightformer form="ring" intensity={4} color={primary} position={[-4, 2, 3]} scale={3} />
        <Lightformer form="rect" intensity={3} color={accent} position={[4, -1, 2]} scale={[2, 4, 1]} />
        <Lightformer form="rect" intensity={2} color="#ffffff" position={[0, 5, -2]} scale={[8, 1, 1]} />
      </Environment>
      <Rig />
    </Canvas>
  );
}
