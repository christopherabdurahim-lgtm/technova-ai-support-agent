"use client";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";

/** A self-contained studio light environment (no HDR downloads): softboxes + warm rim. */
export function StudioEnvironment({ warm = "#ffd9a0" }: { warm?: string }) {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={["#060505"]} />
      <Lightformer form="rect" intensity={2} position={[0, 5, -2]} scale={[10, 2, 1]} rotation-x={Math.PI / 2} />
      <Lightformer form="rect" intensity={2.4} position={[-5, 1.2, 1]} scale={[1.2, 6, 1]} rotation-y={Math.PI / 2} />
      <Lightformer form="rect" intensity={2.4} position={[5, 1.2, 1]} scale={[1.2, 6, 1]} rotation-y={-Math.PI / 2} />
      <Lightformer form="rect" color={warm} intensity={1.8} position={[0, 0.5, 5]} scale={[6, 0.6, 1]} />
      <Lightformer form="ring" color={warm} intensity={2.2} position={[3, 3, -4]} scale={2.2} />
      <Lightformer form="rect" color="#7a1f30" intensity={1.2} position={[-3, -1, -5]} scale={[4, 4, 1]} />
    </Environment>
  );
}

const particleVert = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec2 uMouse;
  attribute float aScale;
  attribute float aSpeed;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    float t = uTime * aSpeed;
    p.y = mod(p.y + t * 0.35 + 4.0, 8.0) - 4.0;
    p.x += sin(t * 0.7 + position.z * 3.0) * 0.18 + uMouse.x * 0.25 * (p.z + 2.0) * 0.2;
    p.z += cos(t * 0.5 + position.x * 2.0) * 0.12;
    p.y += uMouse.y * 0.15 * (p.z + 2.0) * 0.2;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aScale * 34.0 * uPixelRatio / -mv.z;
    float edge = smoothstep(4.0, 2.6, abs(p.y));
    vAlpha = edge * (0.35 + 0.65 * aScale);
  }
`;
const particleFrag = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    a = pow(a, 2.2);
    gl_FragColor = vec4(uColor, a * vAlpha * 0.9);
  }
`;

/** Floating golden "fragrance molecules". */
export function Particles({ count = 600, color = "#e8cf95", pointer }: { count?: number; color?: string; pointer?: React.RefObject<{ x: number; y: number }> }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const scale = new Float32Array(count);
    const speed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = 0.9 + Math.random() * 4.2;
      const a = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 8;
      pos[i * 3 + 2] = Math.sin(a) * r * 0.7 - 0.6;
      scale[i] = Math.pow(Math.random(), 2.4) * 1.2 + 0.15;
      speed[i] = 0.25 + Math.random() * 0.9;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aScale", new THREE.BufferAttribute(scale, 1));
    g.setAttribute("aSpeed", new THREE.BufferAttribute(speed, 1));
    return g;
  }, [count]);
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uPixelRatio: { value: 1 }, uColor: { value: new THREE.Color(color) }, uMouse: { value: new THREE.Vector2() } }),
    [color],
  );
  useFrame((s, dt) => {
    if (!mat.current) return;
    mat.current.uniforms.uTime.value += dt;
    mat.current.uniforms.uPixelRatio.value = s.gl.getPixelRatio();
    if (pointer?.current) mat.current.uniforms.uMouse.value.lerp(new THREE.Vector2(pointer.current.x, pointer.current.y), 0.04);
  });
  return (
    <points geometry={geo} frustumCulled={false}>
      <shaderMaterial ref={mat} vertexShader={particleVert} fragmentShader={particleFrag} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

const smokeFrag = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uSeed;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
    return v;
  }
  void main() {
    vec2 uv = vUv;
    float t = uTime * 0.035 + uSeed;
    vec2 q = vec2(fbm(uv * 2.2 + vec2(0.0, t)), fbm(uv * 2.2 + vec2(5.2, -t)));
    float n = fbm(uv * 1.6 + q * 1.8 + vec2(t * 0.6, -t * 0.4));
    float mask = smoothstep(0.0, 0.35, uv.y) * smoothstep(1.0, 0.55, uv.y) * smoothstep(0.0, 0.3, uv.x) * smoothstep(1.0, 0.7, uv.x);
    float a = smoothstep(0.38, 0.9, n) * mask * uOpacity;
    gl_FragColor = vec4(uColor * (0.6 + n * 0.8), a);
  }
`;
const smokeVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

/** Volumetric-looking atmospheric haze from layered fbm planes. */
export function Smoke({ color = "#b98a55", opacity = 0.35, position = [0, 0, -1.5] as [number, number, number], scale = 9, seed = 0 }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uSeed: { value: seed } }), [color, opacity, seed]);
  useFrame((_, dt) => {
    if (mat.current) mat.current.uniforms.uTime.value += dt;
  });
  return (
    <mesh position={position} scale={[scale, scale * 0.75, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial ref={mat} vertexShader={smokeVert} fragmentShader={smokeFrag} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
}
