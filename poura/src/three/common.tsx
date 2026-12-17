import * as THREE from 'three'
import { useMemo } from 'react'
import { Environment, Lightformer } from '@react-three/drei'
import { shadowTexture, brushedTexture } from './textures'

let _steel: THREE.MeshPhysicalMaterial | null = null
export function steelMaterial() {
  if (!_steel) {
    _steel = new THREE.MeshPhysicalMaterial({
      color: '#e4e1dc',
      metalness: 1,
      roughness: 0.22,
      roughnessMap: brushedTexture(),
      clearcoat: 0.4,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.25,
    })
  }
  return _steel
}

let _dark: THREE.MeshPhysicalMaterial | null = null
export function darkMetalMaterial() {
  if (!_dark) _dark = new THREE.MeshPhysicalMaterial({ color: '#1b1714', metalness: 0.6, roughness: 0.38, clearcoat: 0.5 })
  return _dark
}

let _bean: THREE.MeshPhysicalMaterial | null = null
export function beanMaterial() {
  if (!_bean) {
    _bean = new THREE.MeshPhysicalMaterial({
      color: '#5a321d',
      vertexColors: true,
      roughness: 0.42,
      clearcoat: 0.55,
      clearcoatRoughness: 0.38,
      sheen: 0.3,
      sheenColor: new THREE.Color('#a86a3f'),
    })
  }
  return _bean
}

/** Warm studio: soft key from the window (top-left, like the reference light shafts). */
export function Studio({ intensity = 1, warm = '#ffd9b0' }: { intensity?: number; warm?: string }) {
  return (
    <>
      <ambientLight intensity={0.35 * intensity} color="#ffe8d0" />
      <directionalLight position={[-4, 6, 5]} intensity={2.4 * intensity} color={warm} />
      <directionalLight position={[5, 2, -3]} intensity={0.9 * intensity} color="#ffc69a" />
      <pointLight position={[2, -1, 4]} intensity={6 * intensity} distance={12} color="#ffb98a" />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#b9aea4']} />
        <Lightformer form="rect" intensity={4} color="#fff3e4" position={[-3, 4, 3]} rotation={[0, 0.6, 0]} scale={[4, 6, 1]} />
        <Lightformer form="rect" intensity={2.5} color="#ffffff" position={[0, 0, 5]} scale={[10, 1.2, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#2a1a12" position={[0, -3, 3]} rotation={[-Math.PI / 3, 0, 0]} scale={[10, 2, 1]} />
        <Lightformer form="rect" intensity={2.2} color="#ffe2c4" position={[4, 1, 2]} rotation={[0, -1.1, 0]} scale={[1, 8, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#fff" position={[0, 6, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={0.45} color="#ff9a5c" position={[-5, -1, -3]} rotation={[0, 1.2, 0]} scale={[2, 6, 1]} />
        <Lightformer form="ring" intensity={1.5} color="#fff" position={[0, 1, 6]} scale={2} />
      </Environment>
    </>
  )
}

/** Baked soft contact shadow. */
export function Blob({ size = 1.5, opacity = 1, y = 0, stretch = 1 }: { size?: number; opacity?: number; y?: number; stretch?: number }) {
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity, toneMapped: false }),
    [opacity],
  )
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={y} scale={[size * stretch, size, 1]} material={mat} renderOrder={-1}>
      <planeGeometry />
    </mesh>
  )
}
