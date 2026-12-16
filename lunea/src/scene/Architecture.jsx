import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { ROOMS, DOORS } from '../data/world'
import { mats, worldBox } from '../lib/materials'
import { floorTexture, FLOOR_EXTENT, signTexture, SANS, SERIF } from '../lib/textures'
import { useStore, fx } from '../store'
import { Beam, LightPool } from './Beam'

const T = 0.3 // wall thickness

/* ---------- Floor ---------- */

let floorTex = null
export function prepareFloor() {
  if (!floorTex) floorTex = floorTexture(useStore.getState().quality === 'high' ? 4096 : 2048)
  return floorTex
}

function Floor() {
  const quality = useStore((s) => s.quality)
  const map = prepareFloor()
  const { x0, x1, z0, z1 } = FLOOR_EXTENT
  const w = x1 - x0
  const d = z1 - z0
  return (
    <mesh rotation-x={-Math.PI / 2} position={[(x0 + x1) / 2, 0, (z0 + z1) / 2]} receiveShadow>
      <planeGeometry args={[w, d]} />
      {quality === 'high' ? (
        <MeshReflectorMaterial
          map={map}
          resolution={1024}
          blur={[220, 80]}
          mixBlur={0.9}
          mixStrength={3.2}
          mixContrast={1.1}
          depthScale={0.9}
          minDepthThreshold={0.3}
          maxDepthThreshold={1.6}
          roughness={0.6}
          metalness={0.25}
          mirror={0.75}
          color="#ffffff"
        />
      ) : (
        <meshStandardMaterial map={map} roughness={0.22} metalness={0.35} envMapIntensity={0.8} />
      )}
    </mesh>
  )
}

/* ---------- Walls with door openings ---------- */

function wallSegments(room, doors) {
  const [x0, x1, z0, z1] = room.bounds
  const H = room.height
  const segs = []
  const sides = {
    n: { from: x0, to: x1, fixed: z0 + T / 2, axis: 'x' },
    s: { from: x0, to: x1, fixed: z1 - T / 2, axis: 'x' },
    w: { from: z0, to: z1, fixed: x0 + T / 2, axis: 'z' },
    e: { from: z0, to: z1, fixed: x1 - T / 2, axis: 'z' },
  }
  for (const [side, def] of Object.entries(sides)) {
    const gaps = doors.filter((d) => d.side === side).sort((a, b) => a.at - b.at)
    let cur = def.from
    const push = (a, b, y0, y1) => {
      if (b - a < 0.01 || y1 - y0 < 0.01) return
      const mid = (a + b) / 2
      const len = b - a
      const pos = def.axis === 'x' ? [mid, (y0 + y1) / 2, def.fixed] : [def.fixed, (y0 + y1) / 2, mid]
      const size = def.axis === 'x' ? [len, y1 - y0, T] : [T, y1 - y0, len]
      segs.push({ pos, size, side })
    }
    for (const g of gaps) {
      push(cur, g.at - g.width / 2, 0, H)
      push(g.at - g.width / 2, g.at + g.width / 2, g.height, H)
      cur = g.at + g.width / 2
    }
    push(cur, def.to, 0, H)
  }
  return segs
}

function DoorFrame({ room, door, material, inward = 0.16 }) {
  // A metallic portal frame around a doorway, on the room's inner face.
  const [x0, x1, z0, z1] = room.bounds
  const { side, at, width, height } = door
  let pos, rot
  if (side === 'n') { pos = [at, 0, z0 + T + 0.01]; rot = 0 }
  if (side === 's') { pos = [at, 0, z1 - T - 0.01]; rot = Math.PI }
  if (side === 'w') { pos = [x0 + T + 0.01, 0, at]; rot = Math.PI / 2 }
  if (side === 'e') { pos = [x1 - T - 0.01, 0, at]; rot = -Math.PI / 2 }
  const f = 0.09
  return (
    <group position={pos} rotation-y={rot}>
      <mesh geometry={worldBox(f, height, inward)} material={material} position={[-width / 2 - f / 2, height / 2, 0]} />
      <mesh geometry={worldBox(f, height, inward)} material={material} position={[width / 2 + f / 2, height / 2, 0]} />
      <mesh geometry={worldBox(width + f * 2, f, inward)} material={material} position={[0, height + f / 2, 0]} />
    </group>
  )
}

function Room({ id, wall, ceiling, trim, strip, cornice = true, baseboard = true }) {
  const room = ROOMS[id]
  const doors = DOORS[id] || []
  const segs = useMemo(() => wallSegments(room, doors), [room, doors])
  const [x0, x1, z0, z1] = room.bounds
  const w = x1 - x0
  const d = z1 - z0
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  const H = room.height
  return (
    <group>
      {segs.map((s, i) => (
        <mesh key={i} geometry={worldBox(s.size[0], s.size[1], s.size[2], 0.35)} material={wall} position={s.pos} />
      ))}
      <mesh geometry={worldBox(w, 0.2, d, 0.25)} material={ceiling} position={[cx, H + 0.1, cz]} />
      {/* baseboard + cornice bands: thin trims hugging each wall segment */}
      {segs
        .filter((s) => s.pos[1] - s.size[1] / 2 < 0.01)
        .map((s, i) => {
          const along = s.side === 'n' || s.side === 's'
          const inward = s.side === 'n' || s.side === 'w' ? 1 : -1
          const off = T / 2 + 0.02
          const p = along ? [s.pos[0], 0, s.pos[2] + inward * off] : [s.pos[0] + inward * off, 0, s.pos[2]]
          const len = along ? s.size[0] : s.size[2]
          const geo = along ? worldBox(len, 1, 0.04) : worldBox(0.04, 1, len)
          return (
            <group key={i} position={p}>
              {baseboard && <mesh geometry={geo} material={trim} position-y={0.09} scale-y={0.18} />}
              {cornice && <mesh geometry={geo} material={trim} position-y={H - 0.35} scale-y={0.05} />}
              {strip && <mesh geometry={geo} material={strip} position-y={H - 0.12} scale-y={0.025} />}
            </group>
          )
        })}
      {doors.map((dd, i) => (
        <DoorFrame key={i} room={room} door={dd} material={trim} />
      ))}
    </group>
  )
}

function PanelMoulding({ w, h, y, M, z = 0.01, t = 0.025 }) {
  return (
    <group position={[0, y, z]}>
      <mesh geometry={worldBox(w, t, t)} material={M.gold} position-y={h / 2} />
      <mesh geometry={worldBox(w, t, t)} material={M.gold} position-y={-h / 2} />
      <mesh geometry={worldBox(t, h, t)} material={M.gold} position-x={-w / 2} />
      <mesh geometry={worldBox(t, h, t)} material={M.gold} position-x={w / 2} />
    </group>
  )
}

/* ---------- Pilasters ---------- */

function Pilaster({ position, rot = 0, height, M, capital }) {
  return (
    <group position={position} rotation-y={rot}>
      <mesh geometry={worldBox(0.7, height, 0.28)} material={M.blackMarble} position-y={height / 2} />
      <mesh geometry={worldBox(0.78, 0.3, 0.34)} material={capital} position-y={height - 0.6} />
      <mesh geometry={worldBox(0.78, 0.2, 0.34)} material={capital} position-y={0.1} />
      <mesh geometry={worldBox(0.03, height - 1.2, 0.02)} material={M.goldStrip} position={[0, height / 2 - 0.1, 0.15]} />
    </group>
  )
}

/* ---------- Grand gallery ---------- */

function Moon() {
  const M = mats()
  const g = useRef()
  const r1 = useRef()
  const r2 = useRef()
  useFrame((s, dt) => {
    g.current.rotation.y += dt * 0.03
    r1.current.rotation.z += dt * 0.08
    r2.current.rotation.z -= dt * 0.05
  })
  return (
    <group position={[0, 6.1, -3.2]}>
      <mesh ref={g} material={M.moon}>
        <sphereGeometry args={[1.25, 96, 64]} />
      </mesh>
      <group rotation-x={1.25}>
        <mesh ref={r1} material={M.gold}>
          <torusGeometry args={[1.9, 0.014, 12, 200]} />
        </mesh>
      </group>
      <group rotation-x={1.75} rotation-y={0.5}>
        <mesh ref={r2} material={M.goldSoft}>
          <torusGeometry args={[2.25, 0.008, 12, 200]} />
        </mesh>
      </group>
      <mesh material={M.gold} position-y={1.9}>
        <cylinderGeometry args={[0.006, 0.006, 2.4, 6]} />
      </mesh>
    </group>
  )
}

function Ottoman({ position, M }) {
  return (
    <group position={position}>
      <mesh material={M.leather} position-y={0.22}>
        <cylinderGeometry args={[0.7, 0.7, 0.34, 64]} />
      </mesh>
      <mesh material={M.gold} position-y={0.03}>
        <cylinderGeometry args={[0.62, 0.62, 0.06, 64]} />
      </mesh>
      <mesh material={M.leather} position-y={0.4}>
        <sphereGeometry args={[0.7, 64, 16, 0, Math.PI * 2, 0, 0.35]} />
      </mesh>
    </group>
  )
}

function Gallery() {
  const M = mats()
  const H = ROOMS.gallery.height
  const pil = []
  for (const z of [-11, -4.2, 4.2, 11]) {
    pil.push({ p: [-13.7, 0, z], r: Math.PI / 2 }, { p: [13.7, 0, z], r: -Math.PI / 2 })
  }
  for (const x of [-11.5, -4.2, 4.2, 11.5]) pil.push({ p: [x, 0, -13.7], r: 0 })
  for (const x of [-11, -5, 5, 11]) pil.push({ p: [x, 0, 13.7], r: Math.PI })
  const plaque = useMemo(
    () =>
      signTexture(
        [
          { text: 'LUNÉA', size: 150, y: 210, spacing: 60, weight: 300 },
          { text: 'PARFUMERIE  ·  PARIS', size: 44, y: 340, font: SANS, spacing: 22 },
        ],
        { w: 2048, h: 512 },
      ),
    [],
  )
  return (
    <group>
      <Room id="gallery" wall={M.blackMarble} ceiling={M.ceiling} trim={M.gold} strip={M.warmStrip} />
      {pil.map((p, i) => (
        <Pilaster key={i} position={p.p} rot={p.r} height={H} M={M} capital={M.gold} />
      ))}
      {/* coffered ceiling ribs */}
      {[-7, 0, 7].map((x) => (
        <mesh key={'cx' + x} geometry={worldBox(0.2, 0.3, 27.4)} material={M.goldSoft} position={[x, H - 0.15, 0]} />
      ))}
      {[-7, 0, 7].map((z) => (
        <mesh key={'cz' + z} geometry={worldBox(27.4, 0.3, 0.2)} material={M.goldSoft} position={[0, H - 0.15, z]} />
      ))}
      <mesh material={M.warmStrip} position={[0, H - 0.02, -3.2]} rotation-x={Math.PI / 2}>
        <ringGeometry args={[2.6, 2.7, 128]} />
      </mesh>
      <Moon />
      <mesh position={[0, 5.4, -13.5]}>
        <planeGeometry args={[6.4, 1.6]} />
        <meshBasicMaterial map={plaque} transparent toneMapped={false} depthWrite={false} />
      </mesh>
      <Ottoman position={[-4.6, 0, 3.2]} M={M} />
      <Ottoman position={[4.6, 0, 3.2]} M={M} />
      <Beam position={[0, 4.9, -3.2]} height={3.9} top={1.0} radius={1.6} color="#fff1d6" opacity={0.08} />
    </group>
  )
}

/* ---------- Women ---------- */

function Flowers({ position }) {
  const M = mats()
  const { petals, stems } = useMemo(() => {
    const petals = []
    const stems = []
    let seed = 7
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    for (let f = 0; f < 30; f++) {
      const a = r() * Math.PI * 2
      const rad = 0.08 + r() * 0.42
      const h = 0.55 + r() * 0.75
      const cx = Math.cos(a) * rad
      const cz = Math.sin(a) * rad
      stems.push([cx * 0.4, h / 2, cz * 0.4, h, Math.atan2(cx, h) , Math.atan2(cz, h)])
      const bloom = 0.09 + r() * 0.06
      for (let p = 0; p < 12; p++) {
        const pa = (p / 12) * Math.PI * 2 + r() * 0.3
        const ring = p < 6 ? 0.35 : 0.7
        petals.push([cx + Math.cos(pa) * bloom * ring, h + (p < 6 ? 0.025 : 0) + r() * 0.01, cz + Math.sin(pa) * bloom * ring, bloom * (p < 6 ? 0.8 : 1), pa, f % 3])
      }
    }
    return { petals, stems }
  }, [])
  const petalGeo = useMemo(() => new THREE.SphereGeometry(1, 12, 8).scale(0.5, 0.16, 0.8).rotateZ(-0.5).translate(0, 0, 0), [])
  const mats3 = useMemo(
    () => [
      new THREE.MeshStandardMaterial({ color: '#f6eee2', roughness: 0.6, emissive: '#3a2a1a', emissiveIntensity: 0.2 }),
      new THREE.MeshStandardMaterial({ color: '#f0c9c6', roughness: 0.6, emissive: '#3a1a1a', emissiveIntensity: 0.2 }),
      new THREE.MeshStandardMaterial({ color: '#e9d7b4', roughness: 0.6 }),
    ],
    [],
  )
  const stemMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4a5a3a', roughness: 0.7 }), [])
  return (
    <group position={position}>
      <mesh material={M.whiteMarble} position-y={0.4}>
        <cylinderGeometry args={[0.9, 0.9, 0.06, 64]} />
      </mesh>
      <mesh material={M.gold} position-y={0.2}>
        <cylinderGeometry args={[0.08, 0.2, 0.4, 32]} />
      </mesh>
      <group position-y={0.43}>
        <mesh material={M.gold} position-y={0.22}>
          <latheGeometry args={[[[0, 0], [0.16, 0], [0.22, 0.12], [0.16, 0.3], [0.12, 0.42], [0.14, 0.46]].map(([x, y]) => new THREE.Vector2(x, y)), 48]} />
        </mesh>
        <group position-y={0.4}>
          {stems.map(([x, y, z, h, rx, rz], i) => (
            <mesh key={'s' + i} material={stemMat} position={[x, y, z]} rotation={[rz, 0, -rx]}>
              <cylinderGeometry args={[0.006, 0.008, h, 5]} />
            </mesh>
          ))}
          {petals.map(([x, y, z, s, a, m], i) => (
            <mesh key={i} geometry={petalGeo} material={mats3[m]} position={[x, y, z]} rotation={[0, -a + Math.PI / 2, 0]} scale={s * 0.75}>
            </mesh>
          ))}
        </group>
      </group>
    </group>
  )
}

function Women() {
  const M = mats()
  const H = ROOMS.women.height
  return (
    <group>
      <Room id="women" wall={M.ivoryWall} ceiling={M.ivory} trim={M.gold} strip={M.ivoryGlow} />
      {/* skylight */}
      <mesh material={M.ivoryGlow} position={[23, H - 0.01, 0]} rotation-x={Math.PI / 2}>
        <circleGeometry args={[2.4, 96]} />
      </mesh>
      <mesh material={M.gold} position={[23, H - 0.05, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[2.5, 0.05, 12, 128]} />
      </mesh>
      <Beam position={[23, H, 0]} height={H} top={2.3} radius={3.2} color="#ffe9cc" opacity={0.06} />
      <Flowers position={[22.5, 0, 0]} />
      {/* arched mirror on the back wall */}
      <group position={[31.62, 0, 0]} rotation-y={-Math.PI / 2}>
        <mesh material={M.archGlow} position-y={2.6}>
          <planeGeometry args={[3, 4]} />
        </mesh>
        <mesh material={M.archGlow} position-y={4.6}>
          <circleGeometry args={[1.5, 64, 0, Math.PI]} />
        </mesh>
        <mesh material={M.gold} position-y={4.6}>
          <torusGeometry args={[1.55, 0.04, 12, 96, Math.PI]} />
        </mesh>
        {[-1.55, 1.55].map((x) => (
          <mesh key={x} geometry={worldBox(0.08, 4, 0.08)} material={M.gold} position={[x, 2.6, 0]} />
        ))}
        <mesh geometry={worldBox(3.2, 0.08, 0.08)} material={M.gold} position={[0, 0.6, 0]} />
      </group>
      {/* sconces */}
      {[[18, -8.62], [23, -8.62], [18, 8.62], [23, 8.62]].map(([x, z], i) => (
        <group key={i} position={[x, 3.1, z]}>
          <mesh material={M.gold} geometry={worldBox(0.05, 0.5, 0.05)} />
          <mesh material={M.ivoryGlow} position-y={0.3} scale={[1, 1.6, 1]}>
            <sphereGeometry args={[0.05, 20, 12]} />
          </mesh>
        </group>
      ))}
      {/* wainscot panels with gold mouldings */}
      {[
        ...[16.6, 19.2, 21.8, 24.4].flatMap((x) => [[x, -8.66, 0], [x, 8.66, Math.PI]]),
      ].map(([x, z, r], i) => (
        <group key={'p' + i} position={[x + 0.95, 0, z]} rotation-y={r}>
          <PanelMoulding w={1.9} h={2.3} y={1.55} M={M} />
        </group>
      ))}
    </group>
  )
}

/* ---------- Men ---------- */

function Men() {
  const M = mats()
  const H = ROOMS.men.height
  const ring = useRef()
  useFrame((s, dt) => (ring.current.rotation.z += dt * 0.05))
  return (
    <group>
      <Room id="men" wall={M.blackMarble} ceiling={M.ceiling} trim={M.steel} strip={M.coolStrip} />
      {/* steel fins */}
      {[-8, -7, -6, -2, -1, 0, 1, 2, 6, 7, 8].map((z) => (
        <mesh key={z} geometry={worldBox(0.2, H - 0.6, 0.04)} material={M.darkSteel} position={[-31.6, H / 2, z]} />
      ))}
      {/* linear ceiling lights */}
      {[-4, 0, 4].map((z) => (
        <mesh key={z} geometry={worldBox(14, 0.04, 0.08)} material={M.coolStrip} position={[-23, H - 0.03, z]} />
      ))}
      {/* suspended ring */}
      <group position={[-23, 4.4, 0]} rotation-x={Math.PI / 2}>
        <mesh ref={ring} material={M.steel}>
          <torusGeometry args={[2.2, 0.07, 24, 200]} />
        </mesh>
        <mesh material={M.coolStrip}>
          <torusGeometry args={[2.1, 0.012, 8, 200]} />
        </mesh>
      </group>
      {[[-21, -1.4], [-25, -1.4], [-21, 1.4], [-25, 1.4]].map(([x, z], i) => (
        <mesh key={i} material={M.steel} position={[x, 5.7, z]}>
          <cylinderGeometry args={[0.004, 0.004, 2.6, 4]} />
        </mesh>
      ))}
      {/* low black table with a stone sphere */}
      <group position={[-23, 0, 0]}>
        <mesh geometry={worldBox(2.4, 0.38, 1.2)} material={M.blackMarble} position-y={0.19} />
        <mesh geometry={worldBox(2.44, 0.02, 1.24)} material={M.darkSteel} position-y={0.39} />
        <mesh material={M.darkSteel} position-y={0.62}>
          <sphereGeometry args={[0.22, 48, 32]} />
        </mesh>
      </group>
      {/* the high shelf (hidden piece): only a faint line of light betrays it */}
      <mesh geometry={worldBox(0.03, 0.01, 0.6)} material={M.coolStrip} position={[-31.66, 2.5, -5.25]} />
    </group>
  )
}

/* ---------- Niche ---------- */

function Niche() {
  const M = mats()
  const H = ROOMS.niche.height
  const bottles = useMemo(() => {
    const o = []
    for (let r = 0; r < 5; r++) for (let c = 0; c < 18; c++) if ((r * 7 + c * 3) % 5 !== 0) o.push([-13.6 + c * 0.66, 0.9 + r * 0.7, (r + c) % 3])
    return o
  }, [])
  return (
    <group>
      <Room id="niche" wall={M.darkWood} ceiling={M.darkWood} trim={M.gold} strip={M.amberGlow} />
      {/* wood beams */}
      {[-27, -23, -19].map((z) => (
        <mesh key={z} geometry={worldBox(14, 0.3, 0.3)} material={M.wood} position={[-8, H - 0.15, z]} />
      ))}
      {/* archive wall: shelves of small amber bottles */}
      <group position={[0, 0, -29.55]}>
        <mesh geometry={worldBox(12.4, 4.2, 0.3)} material={M.wood} position={[-8, 2.6, 0]} />
        {[0, 1, 2, 3, 4, 5].map((r) => (
          <mesh key={r} geometry={worldBox(12.4, 0.04, 0.4)} material={M.gold} position={[-8, 0.86 + r * 0.7, 0.2]} />
        ))}
        {bottles.map(([x, y, k], i) => (
          <mesh key={i} position={[x + 0.12, y + 0.14, 0.24]} material={k === 0 ? M.amberGlow : k === 1 ? M.bronze : M.gold}>
            <cylinderGeometry args={[0.05, 0.06, 0.26, 10]} />
          </mesh>
        ))}
      </group>
      {/* reading table + pendants */}
      <group position={[-8, 0, -22.6]}>
        <mesh geometry={worldBox(2.6, 0.08, 1.1)} material={M.wood} position-y={0.86} />
        {[[-1.15, -0.45], [1.15, -0.45], [-1.15, 0.45], [1.15, 0.45]].map(([x, z], i) => (
          <mesh key={i} geometry={worldBox(0.07, 0.84, 0.07)} material={M.gold} position={[x, 0.42, z]} />
        ))}
        <mesh material={M.cabinetGlass} position={[-0.6, 1.1, 0]} renderOrder={4}>
          <sphereGeometry args={[0.18, 32, 24]} />
        </mesh>
        <mesh material={M.amberGlow} position={[-0.6, 1.05, 0]}>
          <sphereGeometry args={[0.11, 24, 16]} />
        </mesh>
        <mesh material={M.gold} position={[0.6, 1.0, 0]}>
          <cylinderGeometry args={[0.02, 0.12, 0.22, 24]} />
        </mesh>
        {[-0.8, 0.8].map((x) => (
          <group key={x} position={[x, 3.2, 0]}>
            <mesh material={M.gold} position-y={1.6}>
              <cylinderGeometry args={[0.005, 0.005, 3.2, 4]} />
            </mesh>
            <mesh material={M.bronze}>
              <coneGeometry args={[0.28, 0.32, 32, 1, true]} />
            </mesh>
            <mesh material={M.warmStrip} position-y={-0.12}>
              <sphereGeometry args={[0.1, 16, 12]} />
            </mesh>
          </group>
        ))}
      </group>
      <LightPool position={[-8, 0.012, -22.6]} size={4.5} color="#ff9a4a" opacity={0.2} texture={M.textures.glow} />
      {/* folding screen hiding the corner piece */}
      <group position={[-12.2, 0, -27.9]} rotation-y={0.75}>
        {[-0.5, 0, 0.5].map((x, i) => (
          <group key={i} position={[x, 0, i === 1 ? 0.08 : 0]} rotation-y={i === 1 ? 0 : 0.2 * (i - 1)}>
            <mesh geometry={worldBox(0.48, 1.9, 0.04)} material={M.wood} position-y={0.95} />
            <PanelMoulding w={0.36} h={1.6} y={0.98} M={M} z={0.025} />
          </group>
        ))}
      </group>
    </group>
  )
}

/* ---------- Exclusive ---------- */

function Stars({ bounds, y, count = 260 }) {
  const geo = useMemo(() => {
    const [x0, x1, z0, z1] = bounds
    const g = new THREE.BufferGeometry()
    const p = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      p[i * 3] = x0 + 0.4 + Math.random() * (x1 - x0 - 0.8)
      p[i * 3 + 1] = y
      p[i * 3 + 2] = z0 + 0.4 + Math.random() * (z1 - z0 - 0.8)
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    return g
  }, [bounds, y, count])
  return (
    <points geometry={geo} raycast={() => null}>
      <pointsMaterial color="#fff6e0" size={0.05} sizeAttenuation transparent opacity={0.9} toneMapped={false} />
    </points>
  )
}

function Exclusive() {
  const M = mats()
  const H = ROOMS.exclusive.height
  const halo = useRef()
  useFrame((s) => {
    halo.current.rotation.z = s.clock.elapsedTime * 0.04
  })
  return (
    <group>
      <Room id="exclusive" wall={M.velvet} ceiling={M.ceiling} trim={M.gold} strip={M.goldStrip} />
      <Stars bounds={ROOMS.exclusive.bounds} y={H - 0.02} />
      <group ref={halo} position={[8, H - 1.4, -24]} rotation-x={Math.PI / 2}>
        <mesh material={M.gold}>
          <torusGeometry args={[3.2, 0.05, 16, 200]} />
        </mesh>
        <mesh material={M.whiteGlow}>
          <torusGeometry args={[3.05, 0.015, 8, 200]} />
        </mesh>
      </group>
      {/* tall gold fluted panels on the back wall */}
      {Array.from({ length: 13 }).map((_, i) => (
        <mesh key={i} geometry={worldBox(0.06, H - 1.2, 0.08)} material={M.goldSoft} position={[2.6 + i * 0.9, H / 2, -29.66]} />
      ))}
      <mesh position={[8, 5.2, -29.6]}>
        <planeGeometry args={[5.4, 1.35]} />
        <meshBasicMaterial
          map={useMemo(
            () =>
              signTexture([
                { text: 'CÉLESTE', size: 140, y: 220, spacing: 50, weight: 300 },
                { text: 'LIMITED EDITIONS  ·  NUMBERED BY HAND', size: 40, y: 350, font: SANS, spacing: 14 },
              ]),
            [],
          )}
          transparent
          toneMapped={false}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}

/* ---------- Entrance & facade ---------- */

function Doors() {
  const left = useRef()
  const right = useRef()
  const M = mats()
  const glass = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: '#d8e2ea', metalness: 0.1, roughness: 0.03, transparent: true, opacity: 0.22, envMapIntensity: 2.5, depthWrite: false, clearcoat: 1, side: THREE.DoubleSide }),
    [],
  )
  useFrame((state, dt) => {
    const cam = state.camera.position
    const near = Math.hypot(cam.x, cam.z - 14) < 9.5 && Math.abs(cam.x) < 7
    const target = fx.forceDoors ?? (near ? 1 : 0)
    fx.doors = THREE.MathUtils.damp(fx.doors, target, 2.2, dt)
    const o = fx.doors * 2.25
    left.current.position.x = -1.1 - o
    right.current.position.x = 1.1 + o
  })
  const Panel = (props) => (
    <group {...props}>
      <mesh geometry={worldBox(2.16, 5.1, 0.04)} material={glass} position-y={2.55} renderOrder={6} />
      <mesh geometry={worldBox(2.2, 0.06, 0.07)} material={M.gold} position-y={0.03} />
      <mesh geometry={worldBox(2.2, 0.06, 0.07)} material={M.gold} position-y={5.1} />
      <mesh geometry={worldBox(0.05, 5.1, 0.07)} material={M.gold} position={[-1.08, 2.55, 0]} />
      <mesh geometry={worldBox(0.05, 5.1, 0.07)} material={M.gold} position={[1.08, 2.55, 0]} />
      <mesh geometry={worldBox(0.04, 1.4, 0.04)} material={M.gold} position={[props.handle, 1.6, 0.09]} />
      <mesh geometry={worldBox(0.04, 1.4, 0.04)} material={M.gold} position={[props.handle, 1.6, -0.09]} />
    </group>
  )
  return (
    <group position={[0, 0, 14.22]}>
      <group ref={left}>
        <Panel handle={0.85} />
      </group>
      <group ref={right}>
        <Panel handle={-0.85} />
      </group>
    </group>
  )
}

function Facade() {
  const M = mats()
  const sign = useMemo(
    () =>
      signTexture(
        [
          { text: 'LUNÉA', size: 210, y: 220, spacing: 90, weight: 300 },
          { text: 'PARFUMERIE', size: 52, y: 390, font: SANS, spacing: 40 },
        ],
        { w: 2048, h: 512 },
      ),
    [],
  )
  const H = 11
  const Z = 14.25
  // Facade wall: x [-34, 34], with the doorway [-2.2, 2.2] x [0, 5.2] cut out.
  return (
    <group>
      <mesh geometry={worldBox(31.8, H, 0.5, 0.3)} material={M.blackMarble} position={[-18.1, H / 2, Z]} />
      <mesh geometry={worldBox(31.8, H, 0.5, 0.3)} material={M.blackMarble} position={[18.1, H / 2, Z]} />
      <mesh geometry={worldBox(4.4, H - 5.2, 0.5, 0.3)} material={M.blackMarble} position={[0, 5.2 + (H - 5.2) / 2, Z]} />
      {/* grand portal */}
      <group position={[0, 0, Z + 0.26]}>
        {[-3.2, 3.2].map((x) => (
          <group key={x} position={[x, 0, 0.3]}>
            <mesh geometry={worldBox(1.0, 8.4, 0.6)} material={M.blackMarble} position-y={4.2} />
            <mesh geometry={worldBox(1.1, 0.35, 0.7)} material={M.gold} position-y={0.17} />
            <mesh geometry={worldBox(1.1, 0.35, 0.7)} material={M.gold} position-y={8.2} />
            <mesh geometry={worldBox(0.05, 7.4, 0.02)} material={M.goldStrip} position={[0, 4.2, 0.31]} />
          </group>
        ))}
        <mesh geometry={worldBox(7.6, 0.7, 0.9)} material={M.blackMarble} position={[0, 8.75, 0.3]} />
        <mesh geometry={worldBox(7.7, 0.08, 0.95)} material={M.gold} position={[0, 8.4, 0.3]} />
        <mesh geometry={worldBox(7.7, 0.08, 0.95)} material={M.gold} position={[0, 9.1, 0.3]} />
        <mesh geometry={worldBox(4.5, 0.1, 0.2)} material={M.gold} position={[0, 5.25, 0.05]} />
        <mesh geometry={worldBox(0.1, 5.2, 0.2)} material={M.gold} position={[-2.25, 2.6, 0.05]} />
        <mesh geometry={worldBox(0.1, 5.2, 0.2)} material={M.gold} position={[2.25, 2.6, 0.05]} />
        <mesh position={[0, 6.75, 0.04]}>
          <planeGeometry args={[6.6, 1.65]} />
          <meshBasicMaterial map={sign} transparent toneMapped={false} depthWrite={false} />
        </mesh>
        {/* glowing interior seen through doors */}
        <mesh material={M.warmStrip} geometry={worldBox(4.4, 0.04, 0.1)} position={[0, 5.15, -0.3]} />
      </group>
      {/* display windows either side */}
      {[-9, 9].map((x) => (
        <group key={x} position={[x, 0, Z + 0.26]}>
          <mesh geometry={worldBox(4.2, 3.4, 0.05)} material={M.ivoryGlow} position-y={3.1} scale={[1, 1, 1]} />
          <mesh geometry={worldBox(4.4, 0.08, 0.2)} material={M.gold} position-y={4.84} />
          <mesh geometry={worldBox(4.4, 0.08, 0.2)} material={M.gold} position-y={1.36} />
          <mesh geometry={worldBox(0.08, 3.5, 0.2)} material={M.gold} position={[-2.16, 3.1, 0]} />
          <mesh geometry={worldBox(0.08, 3.5, 0.2)} material={M.gold} position={[2.16, 3.1, 0]} />
          <WindowBottles />
        </group>
      ))}
      {/* lanterns */}
      {[-6.5, 6.5].map((x) => (
        <group key={x} position={[x, 0, 22]}>
          <mesh material={M.matteBlack} position-y={1.7}>
            <cylinderGeometry args={[0.05, 0.08, 3.4, 16]} />
          </mesh>
          <mesh material={M.gold} position-y={0.05}>
            <cylinderGeometry args={[0.22, 0.26, 0.1, 24]} />
          </mesh>
          <mesh material={M.warmStrip} position-y={3.55}>
            <sphereGeometry args={[0.2, 24, 16]} />
          </mesh>
          <mesh material={M.gold} position-y={3.82}>
            <coneGeometry args={[0.24, 0.16, 24]} />
          </mesh>
        </group>
      ))}
      {/* topiary planters */}
      {[-4.4, 4.4].map((x) => (
        <group key={x} position={[x, 0, 16.4]}>
          <mesh geometry={worldBox(0.9, 0.9, 0.9)} material={M.blackMarble} position-y={0.45} />
          <mesh geometry={worldBox(0.94, 0.04, 0.94)} material={M.gold} position-y={0.9} />
          <mesh position-y={1.55}>
            <sphereGeometry args={[0.62, 32, 24]} />
            <meshStandardMaterial color="#0e1a12" roughness={0.95} />
          </mesh>
        </group>
      ))}
      {/* stone column by the hidden piece */}
      <mesh geometry={worldBox(0.6, 0.3, 0.6)} material={M.blackMarble} position={[13.2, 0.15, 16.4]} />
      <Doors />
    </group>
  )
}

function WindowBottles() {
  const M = mats()
  return (
    <group position-z={-0.1}>
      {[-1.2, -0.4, 0.4, 1.2].map((x, i) => (
        <group key={x} position={[x, 1.42, 0.25]}>
          <mesh material={M.blackMarble} geometry={worldBox(0.5, 0.5 + (i % 2) * 0.3, 0.5)} position-y={(0.5 + (i % 2) * 0.3) / 2} />
          <mesh material={i % 2 ? M.gold : M.amberGlow} position-y={0.7 + (i % 2) * 0.3}>
            <cylinderGeometry args={[0.08, 0.1, 0.32, 24]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Sky() {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const n = 900
    const p = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const th = Math.random() * Math.PI * 2
      const ph = Math.random() * 0.45 * Math.PI
      const r = 120
      p[i * 3] = Math.cos(th) * Math.sin(ph) * r
      p[i * 3 + 1] = Math.cos(ph) * r * 0.6 + 12
      p[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * r + 20
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    return g
  }, [])
  return (
    <points geometry={geo} raycast={() => null}>
      <pointsMaterial color="#cfd8ff" size={0.35} sizeAttenuation transparent opacity={0.7} fog={false} toneMapped={false} />
    </points>
  )
}

/* ---------- Lights ---------- */

function RoomLights() {
  const refs = useRef([])
  const quality = useStore((s) => s.quality)
  const defs = useMemo(
    () => [
      { kind: 'spot', pos: [0, 8.6, 1.5], target: [0, 1, -3.2], color: '#ffe2b8', i: 120, angle: 0.45, pen: 0.8 },
      { kind: 'point', pos: [-9, 6, 0], color: '#ffcf96', i: 22, d: 22 },
      { kind: 'point', pos: [9, 6, 0], color: '#ffcf96', i: 22, d: 22 },
      { kind: 'point', pos: [23, 5.5, 0], color: '#ffe0bd', i: 40, d: 18 },
      { kind: 'point', pos: [-23, 5.6, 0], color: '#b7ccff', i: 30, d: 18 },
      { kind: 'point', pos: [-8, 4.2, -22.5], color: '#ff9e52', i: 16, d: 14 },
      { kind: 'spot', pos: [8, 7.6, -18], target: [8, 1, -25], color: '#f3efff', i: 90, angle: 0.55, pen: 0.6 },
      { kind: 'point', pos: [0, 7, 24], color: '#ffd29a', i: 30, d: 26 },
      ...(quality === 'high' ? [{ kind: 'point', pos: [0, 3, 6], color: '#ffd7a8', i: 10, d: 14 }] : []),
    ],
    [quality],
  )
  useFrame(() => {
    const k = 1 - 0.7 * fx.dim
    refs.current.forEach((l, i) => l && (l.intensity = defs[i].i * k))
  })
  return defs.map((d, i) =>
    d.kind === 'spot' ? (
      <spotLight
        key={i}
        ref={(r) => (refs.current[i] = r)}
        position={d.pos}
        color={d.color}
        intensity={d.i}
        angle={d.angle}
        penumbra={d.pen}
        distance={20}
        decay={1.6}
        target-position={d.target}
        onUpdate={(self) => self.target.updateMatrixWorld()}
      />
    ) : (
      <pointLight key={i} ref={(r) => (refs.current[i] = r)} position={d.pos} color={d.color} intensity={d.i} distance={d.d} decay={1.6} />
    ),
  )
}

function DimDriver() {
  const M = mats()
  useFrame((state, dt) => {
    const target = useStore.getState().focused ? 1 : 0
    fx.dim = THREE.MathUtils.damp(fx.dim, target, 3, dt)
    const k = 1 - 0.6 * fx.dim
    for (const m of M.dimmable) m.emissiveIntensity = m.userData.base * k
    state.scene.environmentIntensity = 1 - 0.45 * fx.dim
  })
  return null
}

export function Architecture() {
  return (
    <group>
      <Floor />
      <Gallery />
      <Women />
      <Men />
      <Niche />
      <Exclusive />
      <Facade />
      <Sky />
      <RoomLights />
      <DimDriver />
    </group>
  )
}

export { SERIF }
