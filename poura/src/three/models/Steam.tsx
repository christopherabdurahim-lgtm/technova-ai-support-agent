import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import type { ThreeElements } from '@react-three/fiber'
import { makeSteamMaterial } from '../shaders'

export function Steam({
  opacity,
  width = 0.9,
  height = 2.2,
  layers = 3,
  seed = 0,
  ...props
}: { opacity: () => number; width?: number; height?: number; layers?: number; seed?: number } & ThreeElements['group']) {
  const mats = useMemo(() => Array.from({ length: layers }, (_, i) => makeSteamMaterial(seed + i * 1.37)), [layers, seed])
  useFrame((state) => {
    const o = opacity()
    for (const m of mats) {
      m.uniforms.uTime.value = state.clock.elapsedTime
      m.uniforms.uOpacity.value = o
    }
  })
  return (
    <group {...props}>
      {mats.map((m, i) => (
        <Billboard key={i} lockX lockZ position={[(i - (layers - 1) / 2) * width * 0.12, 0, i * 0.01]}>
          <mesh material={m} position-y={height / 2} scale={[width * (1 - i * 0.12), height, 1]} renderOrder={5}>
            <planeGeometry />
          </mesh>
        </Billboard>
      ))}
    </group>
  )
}

