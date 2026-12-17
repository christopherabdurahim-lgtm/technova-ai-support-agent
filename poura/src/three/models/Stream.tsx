import * as THREE from 'three'
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { makeStreamMaterial } from '../shaders'

const unitCylinder = (() => {
  const g = new THREE.CylinderGeometry(1, 1, 1, 14, 48, true)
  g.translate(0, 0.5, 0)
  return g
})()

/**
 * Liquid stream bent along a quadratic Bézier. `update` fills in P0/P1/P2
 * (world space) and returns {head, tail} reveal amounts each frame.
 */
export function Stream({
  update,
  color = '#f3e3cc',
  r0 = 0.028,
  r1 = 0.016,
  opacity = 1,
}: {
  update: (p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3) => { head: number; tail: number }
  color?: string
  r0?: number
  r1?: number
  opacity?: number
}) {
  const mat = useMemo(() => {
    const m = makeStreamMaterial(color)
    m.uniforms.uR0.value = r0
    m.uniforms.uR1.value = r1
    m.uniforms.uOpacity.value = opacity
    return m
  }, [color, r0, r1, opacity])
  useFrame((state) => {
    const u = mat.uniforms
    const { head, tail } = update(u.uP0.value, u.uP1.value, u.uP2.value)
    u.uHead.value = head
    u.uTail.value = tail
    u.uTime.value = state.clock.elapsedTime
  })
  return <mesh geometry={unitCylinder} material={mat} frustumCulled={false} renderOrder={4} />
}
