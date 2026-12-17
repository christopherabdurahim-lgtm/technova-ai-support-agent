import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { lathe, vessel, memoGeo } from '../geometry'
import { steelMaterial, darkMetalMaterial } from '../common'
import { makeGlassMaterial } from '../shaders'
import { BeanPile } from './Beans'
import { story } from '../../lib/story'

/** Where beans leave the grinder, in grinder-local space. */
export const GRINDER_SPOUT = new THREE.Vector3(0, -0.98, 0.5)

function knobGeometry() {
  return memoGeo('knob', () => {
    const g = new THREE.CylinderGeometry(0.21, 0.23, 0.16, 96, 1)
    const p = g.attributes.position as THREE.BufferAttribute
    const v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      const r = Math.hypot(v.x, v.z)
      if (r > 0.15) {
        const a = Math.atan2(v.z, v.x)
        const k = 1 + 0.035 * Math.cos(a * 30)
        p.setXYZ(i, v.x * k, v.y, v.z * k)
      }
    }
    g.computeVertexNormals()
    return g
  })
}

export function Grinder() {
  const knob = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Group>(null!)
  const glass = useMemo(() => makeGlassMaterial('#f3ede4', 1.1), [])
  const steel = steelMaterial()
  const dark = darkMetalMaterial()

  const bodyGeo = lathe('grinder-body', [
    [0, -1.4],
    [0.44, -1.4],
    [0.5, -1.36],
    [0.515, -1.2],
    [0.52, -0.4],
    [0.51, 0.0],
    [0.48, 0.12],
    [0.4, 0.17],
    [0, 0.18],
  ])
  const collarGeo = lathe('grinder-collar', [
    [0, 0.14],
    [0.37, 0.14],
    [0.38, 0.2],
    [0.36, 0.3],
    [0.31, 0.34],
    [0, 0.34],
  ])
  const hopperGeo = vessel(
    'grinder-hopper',
    [
      [0.29, 0.32],
      [0.31, 0.42],
      [0.42, 0.75],
      [0.53, 1.12],
      [0.57, 1.32],
    ],
    0.022,
    { floor: 0.33 },
  )
  const rimGeo = lathe('grinder-rim', [
    [0.54, 1.28],
    [0.6, 1.3],
    [0.61, 1.36],
    [0.58, 1.38],
    [0.54, 1.36],
  ], { smooth: false })

  useFrame((_, dt) => {
    const k = story.knob * Math.PI * 1.5
    knob.current.rotation.x = THREE.MathUtils.damp(knob.current.rotation.x, k, 6, dt)
    // tiny motor vibration while grinding
    const v = story.grindFlow > 0.05 ? Math.sin(performance.now() * 0.09) * 0.0025 * story.grindFlow : 0
    body.current.position.x = v
  })

  return (
    <group ref={body}>
      {/* plinth */}
      <RoundedBox args={[1.3, 0.16, 1.2]} radius={0.06} smoothness={4} position={[0, -1.5, 0.05]} material={steel} />
      <RoundedBox args={[0.78, 0.025, 0.5]} radius={0.01} position={[0, -1.41, 0.32]} material={dark} />
      {/* body */}
      <mesh geometry={bodyGeo} material={steel} />
      {/* front chute housing */}
      <RoundedBox args={[0.44, 0.62, 0.34]} radius={0.08} smoothness={4} position={[0, -0.62, 0.38]} material={steel} />
      <mesh position={[0, -0.88, 0.5]} material={dark}>
        <cylinderGeometry args={[0.09, 0.075, 0.22, 32]} />
      </mesh>
      <mesh position={[0, -0.99, 0.5]} material={dark}>
        <torusGeometry args={[0.075, 0.012, 12, 32]} />
      </mesh>
      {/* badge */}
      <RoundedBox args={[0.24, 0.05, 0.01]} radius={0.01} position={[0, -0.38, 0.56]} material={dark} />
      {/* grind dial on the side */}
      <group position={[0.52, -0.45, 0.05]} rotation={[0, 0, -Math.PI / 2]}>
        <group ref={knob}>
          <mesh geometry={knobGeometry()} material={steel} position={[0, 0.08, 0]} />
          <mesh position={[0, 0.17, 0.13]} material={dark}>
            <sphereGeometry args={[0.022, 16, 16]} />
          </mesh>
        </group>
        <mesh position={[0, 0.0, 0]} material={dark}>
          <cylinderGeometry args={[0.25, 0.25, 0.02, 48]} />
        </mesh>
      </group>
      {/* collar + glass hopper (open top, beans visible) */}
      <mesh geometry={collarGeo} material={dark} />
      <BeanPile count={240} y0={0.36} y1={1.02} r0={0.28} r1={0.5} size={0.082} seed={3} mound={0.1} />
      <mesh geometry={hopperGeo} material={glass} renderOrder={2} />
      <mesh geometry={rimGeo} material={dark} />
    </group>
  )
}
