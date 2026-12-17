import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { lathe, vessel, taperedTube, liquidVolume, memoGeo } from '../geometry'
import { makeGlassMaterial } from '../shaders'
import { story } from '../../lib/story'

const CARAFE_INNER: [number, number][] = [
  [0.46, 0.035],
  [0.57, 0.1],
  [0.635, 0.3],
  [0.595, 0.55],
  [0.44, 0.79],
  [0.38, 0.9],
]
const BED_PROFILE: [number, number][] = [
  [0.12, 0.13],
  [0.35, 0.36],
  [0.62, 0.66],
]

function filterGeometry() {
  return memoGeo('filter', () => {
    const g = lathe('filter-base', [
      [0.1, 0.1],
      [0.45, 0.5],
      [0.76, 0.86],
      [0.8, 1.04],
    ], { segments: 120, samples: 40 }).clone()
    const p = g.attributes.position as THREE.BufferAttribute
    const v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      const a = Math.atan2(v.z, v.x)
      const h = THREE.MathUtils.smoothstep(v.y, 0.2, 1.04)
      const fold = 1 + Math.abs(Math.sin(a * 9)) * 0.06 * h - 0.03 * h
      p.setXYZ(i, v.x * fold, v.y + Math.sin(a * 9) * 0.012 * h, v.z * fold)
    }
    g.computeVertexNormals()
    return g
  })
}

/** Glass server + V60-style dripper with paper filter, coffee bed and liquid that fills with scroll. */
export function PourOver() {
  const glass = useMemo(() => makeGlassMaterial('#fff6ea', 1.15), [])
  const glassD = useMemo(() => makeGlassMaterial('#fff1e2', 1.0), [])
  const paper = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#f4eee4', roughness: 0.92, side: THREE.DoubleSide }),
    [],
  )
  const coffee = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#2a1209',
        roughness: 0.08,
        clearcoat: 1,
        transparent: true,
        opacity: 0.94,
        sheen: 0.5,
        sheenColor: new THREE.Color('#9a4a1c'),
      }),
    [],
  )
  const bedMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#4a2a18', roughness: 0.95 }),
    [],
  )
  const liquid = useRef<THREE.Mesh>(null!)
  const bed = useRef<THREE.Mesh>(null!)
  const last = useRef({ fill: -1, bed: -1 })

  const carafe = vessel(
    'carafe',
    [
      [0.5, 0],
      [0.6, 0.07],
      [0.66, 0.3],
      [0.62, 0.56],
      [0.47, 0.8],
      [0.4, 0.92],
      [0.43, 1.0],
    ],
    0.024,
    { floor: 0.03 },
  )
  const handle = taperedTube(
    'carafe-handle',
    [
      new THREE.Vector3(0.6, 0.72, 0),
      new THREE.Vector3(0.86, 0.72, 0),
      new THREE.Vector3(0.92, 0.45, 0),
      new THREE.Vector3(0.82, 0.22, 0),
      new THREE.Vector3(0.64, 0.2, 0),
    ],
    () => 0.045,
    48,
    12,
  )
  const cone = vessel(
    'dripper',
    [
      [0.11, 0.05],
      [0.17, 0.14],
      [0.5, 0.5],
      [0.76, 0.82],
      [0.82, 0.88],
    ],
    0.026,
    { floor: 0.06 },
  )
  const plate = lathe(
    'dripper-plate',
    [
      [0.08, 0],
      [0.54, 0],
      [0.56, 0.02],
      [0.54, 0.045],
      [0.08, 0.045],
    ],
    { smooth: false },
  )

  useEffect(() => () => {
    liquid.current?.geometry.dispose()
    bed.current?.geometry.dispose()
  }, [])

  useFrame(() => {
    const f = Math.round(story.fill * 200) / 200
    if (f !== last.current.fill) {
      last.current.fill = f
      const g = f > 0.004 ? liquidVolume(CARAFE_INNER, 0.035 + f * 0.62) : null
      liquid.current.geometry.dispose()
      liquid.current.geometry = g ?? new THREE.BufferGeometry()
    }
    const b = Math.round((0.2 + story.bloom * 0.28) * 100) / 100
    if (b !== last.current.bed) {
      last.current.bed = b
      bed.current.geometry.dispose()
      bed.current.geometry = liquidVolume(BED_PROFILE, 0.13 + b) ?? new THREE.BufferGeometry()
    }
    const wet = story.bloom
    bedMat.color.setRGB(0.29 - wet * 0.14, 0.165 - wet * 0.09, 0.094 - wet * 0.05)
    bedMat.roughness = 0.95 - wet * 0.75
  })

  return (
    <group>
      {/* server */}
      <mesh ref={liquid} material={coffee} renderOrder={1} />
      <mesh geometry={carafe} material={glass} renderOrder={3} />
      <mesh geometry={handle} material={glass} renderOrder={3} />
      {/* dripper on top */}
      <group position-y={0.98}>
        <mesh geometry={plate} material={glassD} renderOrder={3} />
        <mesh ref={bed} material={bedMat} renderOrder={1} />
        <mesh geometry={filterGeometry()} material={paper} renderOrder={2} />
        <mesh geometry={cone} material={glassD} renderOrder={3} />
      </group>
    </group>
  )
}

export const POUR_TARGET_Y = 0.98 + 0.5
export const CARAFE_LEVEL = (fill: number) => 0.035 + fill * 0.62
