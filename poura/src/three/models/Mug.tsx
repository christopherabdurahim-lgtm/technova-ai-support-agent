import * as THREE from 'three'
import { useMemo } from 'react'
import { vessel, taperedTube } from '../geometry'
import { stonewareTextures, coffeeSurfaceTexture } from '../textures'

/** Hand-thrown stoneware mug with a dripping reactive glaze (the SIP hero). */
export function Mug({
  clay = '#3d2a20',
  glaze = '#cfc6b6',
  glaze2 = '#a99c88',
  coffee = 'black' as 'black' | 'crema' | 'latteArt',
  level = 0.82,
}: {
  clay?: string
  glaze?: string
  glaze2?: string
  coffee?: 'black' | 'crema' | 'latteArt'
  level?: number
}) {
  const tex = stonewareTextures({ clay, glaze, glaze2, line: 0.3, seed: 21 })
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: tex.map,
        roughnessMap: tex.rough,
        roughness: 1,
        clearcoat: 0.35,
        clearcoatRoughness: 0.4,
      }),
    [tex],
  )
  const handleMat = useMemo(() => {
    const m = mat.clone()
    m.map = tex.map.clone()
    m.map.needsUpdate = true
    m.map.repeat.set(0.05, 0.5)
    m.map.offset.set(0.2, 0.42)
    return m
  }, [mat, tex])
  const outer: [number, number][] = [
    [0.5, 0],
    [0.57, 0.04],
    [0.62, 0.2],
    [0.64, 0.55],
    [0.63, 0.95],
    [0.6, 1.2],
    [0.615, 1.28],
  ]
  const body = vessel('mug-body', outer, 0.05, { floor: 0.1 })
  const handle = taperedTube(
    'mug-handle',
    [
      new THREE.Vector3(0.58, 1.02, 0),
      new THREE.Vector3(0.92, 1.0, 0),
      new THREE.Vector3(1.06, 0.72, 0),
      new THREE.Vector3(0.92, 0.38, 0),
      new THREE.Vector3(0.6, 0.32, 0),
    ],
    (t) => 0.085 + Math.sin(t * Math.PI) * -0.015,
    64,
    18,
  )
  const surface = useMemo(
    () => new THREE.MeshPhysicalMaterial({ map: coffeeSurfaceTexture(coffee), roughness: 0.12, clearcoat: 1 }),
    [coffee],
  )
  return (
    <group>
      {/* turn the lathe's UV seam to the back */}
      <mesh geometry={body} material={mat} rotation-y={Math.PI} />
      <mesh geometry={handle} material={handleMat} />
      <mesh rotation-x={-Math.PI / 2} position-y={1.28 * level} material={surface}>
        <circleGeometry args={[0.575 - (1 - level) * 0.02, 64]} />
      </mesh>
    </group>
  )
}
