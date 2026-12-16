import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { fx } from '../store'

// Fake volumetric light cone: additive, fades along its length and at its silhouette.
const vert = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`
const frag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    float along = pow(vUv.y, 1.6);
    float edge = pow(abs(dot(vN, vV)), 2.2);
    float shimmer = 0.85 + 0.15 * sin(uTime * 0.7 + vUv.x * 18.0);
    gl_FragColor = vec4(uColor * along * edge * uOpacity * shimmer, 1.0);
  }
`

export function Beam({ position = [0, 0, 0], height = 3, top = 0.08, radius = 0.6, color = '#ffe2b0', opacity = 0.18, hotRef, hot = 0 }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uTime: { value: 0 } },
        vertexShader: vert,
        fragmentShader: frag,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [color, opacity],
  )
  const geo = useMemo(() => new THREE.CylinderGeometry(top, radius, height, 40, 1, true).translate(0, -height / 2, 0), [top, radius, height])
  const cur = useRef(0)
  useFrame((s, dt) => {
    const h = hotRef ? hotRef.current : hot
    cur.current = THREE.MathUtils.damp(cur.current, h, 6, dt)
    mat.uniforms.uTime.value = s.clock.elapsedTime
    mat.uniforms.uOpacity.value = opacity * (1 + cur.current * 1.4) * (1 - 0.55 * fx.dim)
  })
  return <mesh geometry={geo} material={mat} position={position} renderOrder={5} raycast={() => null} />
}

// Soft pool of light on a surface.
export function LightPool({ position, size = 1.5, color = '#ffd9a0', opacity = 0.35, texture }) {
  return (
    <mesh position={position} rotation-x={-Math.PI / 2} raycast={() => null} renderOrder={1}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={texture} color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}
