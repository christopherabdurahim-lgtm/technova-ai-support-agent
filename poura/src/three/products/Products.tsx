import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { PerspectiveCamera, RoundedBox } from '@react-three/drei'
import { vessel, taperedTube, liquidBand, lathe, memoGeo } from '../geometry'
import { coffeeSurfaceTexture, bagLabelTexture, stonewareTextures } from '../textures'
import { makeGlassMaterial } from '../shaders'
import { Studio, Blob } from '../common'
import { Steam } from '../models/Steam'
import { BeanPile } from '../models/Beans'
import type { ProductId } from '../../data/products'

const porcelain = () =>
  new THREE.MeshPhysicalMaterial({ color: '#f6f1ea', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.2 })

function Saucer({ r = 1, color }: { r?: number; color?: THREE.Material }) {
  const geo = lathe(
    'saucer-' + r,
    [
      [0, 0],
      [r * 0.5, 0],
      [r * 0.56, 0.03],
      [r * 0.6, 0.05],
      [r * 0.9, 0.08],
      [r, 0.13],
      [r * 0.98, 0.15],
      [r * 0.88, 0.11],
      [r * 0.6, 0.085],
      [0, 0.085],
    ],
    { smooth: true, samples: 48 },
  )
  const mat = useMemo(() => color ?? porcelain(), [color])
  return <mesh geometry={geo} material={mat} />
}

function Espresso() {
  const mat = useMemo(porcelain, [])
  const body = vessel(
    'espresso-cup',
    [
      [0.28, 0],
      [0.33, 0.03],
      [0.4, 0.2],
      [0.44, 0.45],
      [0.46, 0.62],
    ],
    0.045,
    { floor: 0.08 },
  )
  const handle = taperedTube(
    'espresso-handle',
    [new THREE.Vector3(0.42, 0.52, 0), new THREE.Vector3(0.66, 0.5, 0), new THREE.Vector3(0.68, 0.3, 0), new THREE.Vector3(0.4, 0.22, 0)],
    () => 0.045,
    40,
    12,
  )
  const crema = useMemo(() => new THREE.MeshPhysicalMaterial({ map: coffeeSurfaceTexture('crema'), roughness: 0.35, clearcoat: 0.6 }), [])
  return (
    <group>
      <Saucer r={0.85} />
      <group position-y={0.085}>
        <mesh geometry={body} material={mat} />
        <mesh geometry={handle} material={mat} />
        <mesh rotation-x={-Math.PI / 2} position-y={0.55} material={crema}>
          <circleGeometry args={[0.405, 48]} />
        </mesh>
      </group>
      <Steam position={[0, 0.6, 0]} width={0.7} height={1.3} layers={2} opacity={() => 0.55} seed={3} />
    </group>
  )
}

function Latte() {
  const glass = useMemo(() => makeGlassMaterial('#fff7ec', 1.2), [])
  const prof: [number, number][] = [
    [0.36, 0],
    [0.38, 0.05],
    [0.4, 0.6],
    [0.44, 1.3],
    [0.47, 1.85],
  ]
  const inner: [number, number][] = [
    [0.33, 0.08],
    [0.36, 0.6],
    [0.4, 1.3],
    [0.43, 1.8],
  ]
  const outer = vessel('latte-glass', prof, 0.025, { floor: 0.08 })
  const layers = useMemo(() => {
    const defs: [number, number, string, number][] = [
      [0.08, 0.36, '#9a531d', 0.15], // caramel
      [0.36, 1.02, '#efe0c8', 0.6], // milk
      [1.02, 1.28, '#6b3518', 0.3], // espresso band
      [1.28, 1.42, '#c79a6c', 0.5], // blend
      [1.42, 1.66, '#f7efe2', 0.9], // foam
    ]
    return defs.map(([a, b, c, r]) => ({
      g: liquidBand(inner, a, b),
      m: new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: 0.3 }),
    }))
  }, [])
  const drizzle = useMemo(() => {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 40; i++) {
      const t = i / 40
      const a = t * Math.PI * 5
      const y = 1.6 - t * 1.25
      const r = 0.34 + 0.06 * (y / 1.8)
      pts.push(new THREE.Vector3(Math.cos(a) * r, y + Math.sin(t * 30) * 0.02, Math.sin(a) * r))
    }
    return taperedTube('latte-drizzle', pts, (t) => 0.018 * (1 - t * 0.6), 160, 8)
  }, [])
  const caramel = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#8a4512', roughness: 0.15, clearcoat: 1 }), [])
  return (
    <group>
      {layers.map((l, i) => (
        <mesh key={i} geometry={l.g} material={l.m} renderOrder={1} />
      ))}
      <mesh geometry={drizzle} material={caramel} renderOrder={2} />
      <mesh geometry={outer} material={glass} renderOrder={3} />
      <mesh rotation-x={-Math.PI / 2} position-y={1.67} material={layers[4].m}>
        <circleGeometry args={[0.41, 48]} />
      </mesh>
    </group>
  )
}

function Cappuccino() {
  const tex = stonewareTextures({ clay: '#6b3b26', glaze: '#e9e1d4', glaze2: '#cdbfa9', line: 0.18, seed: 33 })
  const mat = useMemo(
    () => new THREE.MeshPhysicalMaterial({ map: tex.map, roughnessMap: tex.rough, roughness: 1, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    [tex],
  )
  const body = vessel(
    'capp-cup',
    [
      [0.34, 0],
      [0.42, 0.05],
      [0.6, 0.25],
      [0.72, 0.5],
      [0.76, 0.7],
    ],
    0.045,
    { floor: 0.08 },
  )
  const handle = taperedTube(
    'capp-handle',
    [new THREE.Vector3(0.7, 0.6, 0), new THREE.Vector3(0.98, 0.58, 0), new THREE.Vector3(1.0, 0.36, 0), new THREE.Vector3(0.62, 0.3, 0)],
    () => 0.055,
    40,
    12,
  )
  const art = useMemo(() => new THREE.MeshPhysicalMaterial({ map: coffeeSurfaceTexture('latteArt'), roughness: 0.55, clearcoat: 0.3 }), [])
  const saucerMat = useMemo(() => mat.clone(), [mat])
  return (
    <group>
      <Saucer r={1.15} color={saucerMat} />
      <group position-y={0.085}>
        <mesh geometry={body} material={mat} />
        <mesh geometry={handle} material={mat} />
        <mesh rotation-x={-Math.PI / 2} rotation-z={0.6} position-y={0.64} material={art}>
          <circleGeometry args={[0.69, 64]} />
        </mesh>
      </group>
      <Steam position={[0, 0.7, 0]} width={0.9} height={1.4} layers={2} opacity={() => 0.4} seed={6} />
    </group>
  )
}

function pouchGeometry() {
  return memoGeo('pouch', () => {
    const g = new THREE.BoxGeometry(1.3, 1.9, 0.5, 24, 32, 8)
    const p = g.attributes.position as THREE.BufferAttribute
    const v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      const nx = v.x / 0.65
      const ny = (v.y + 0.95) / 1.9
      // puff in the middle, pinched at the top seal, gusseted base
      const puff = (1 - nx * nx) * Math.sin(Math.PI * Math.min(1, ny * 1.05)) * 0.95 + 0.05
      const z = v.z * puff * (ny > 0.88 ? THREE.MathUtils.lerp(1, 0.05, (ny - 0.88) / 0.12) : 1)
      const x = v.x * (1 - 0.06 * Math.sin(ny * Math.PI))
      p.setXYZ(i, x, v.y, z)
    }
    g.computeVertexNormals()
    return g
  })
}

function BeansBag() {
  const label = bagLabelTexture()
  const mats = useMemo(() => {
    const side = new THREE.MeshPhysicalMaterial({ color: '#2b1810', roughness: 0.55, clearcoat: 0.25, sheen: 0.4, sheenColor: new THREE.Color('#7a4a30') })
    const front = new THREE.MeshPhysicalMaterial({ map: label, roughness: 0.5, clearcoat: 0.25 })
    // BoxGeometry groups: +x, -x, +y, -y, +z, -z
    return [side, side, side, side, front, front]
  }, [label])
  return (
    <group>
      <mesh geometry={pouchGeometry()} material={mats} position-y={0.95} rotation-y={-0.25} />
      <RoundedBox args={[0.24, 0.24, 0.05]} radius={0.04} position={[-0.18, 1.62, 0.17]} rotation-y={-0.25}>
        <meshStandardMaterial color="#120a06" roughness={0.4} />
      </RoundedBox>
      <group position={[0.95, 0, 0.35]}>
        <BeanPile count={60} y0={0.04} y1={0.18} r0={0.42} r1={0.2} size={0.1} seed={12} mound={0.15} />
      </group>
      <group position={[-0.9, 0, 0.55]}>
        <BeanPile count={14} y0={0.04} y1={0.06} r0={0.3} r1={0.25} size={0.1} seed={19} mound={0} />
      </group>
    </group>
  )
}

const MODELS: Record<ProductId, { C: () => React.ReactElement; y: number; dist: number; blob: number }> = {
  espresso: { C: Espresso, y: 0.45, dist: 4.2, blob: 2 },
  latte: { C: Latte, y: 0.9, dist: 5.2, blob: 1.4 },
  cappuccino: { C: Cappuccino, y: 0.45, dist: 4.6, blob: 2.6 },
  beans: { C: BeansBag, y: 0.9, dist: 5.4, blob: 3.2 },
}

/** One product turntable, rendered inside a drei <View>. */
export function ProductScene({ id, input }: { id: ProductId; input: { current: { rot: number; tilt: number; hover: number; drag: number } } }) {
  const g = useRef<THREE.Group>(null!)
  const { C, y, dist, blob } = MODELS[id]
  useFrame((state, dt) => {
    const i = input.current
    const target = i.rot + i.drag + state.clock.elapsedTime * 0.12
    g.current.rotation.y = THREE.MathUtils.damp(g.current.rotation.y, target, 5, dt)
    g.current.rotation.x = THREE.MathUtils.damp(g.current.rotation.x, i.tilt * 0.12, 5, dt)
    const s = 1 + i.hover * 0.05
    g.current.scale.setScalar(THREE.MathUtils.damp(g.current.scale.x, s, 6, dt))
    g.current.position.y = Math.sin(state.clock.elapsedTime * 0.9) * 0.03
  })
  return (
    <>
      <PerspectiveCamera makeDefault fov={28} position={[0, y + 1.1, dist]} onUpdate={(c) => c.lookAt(0, y, 0)} />
      <Studio intensity={1.05} />
      <group ref={g}>
        <C />
      </group>
      <Blob size={blob} y={0.001} opacity={0.55} />
    </>
  )
}
