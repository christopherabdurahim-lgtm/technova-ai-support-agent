import * as THREE from 'three'
import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import { story } from '../lib/story'
import { Studio, Blob } from './common'
import { Grinder, GRINDER_SPOUT } from './models/Grinder'
import { BeanStream } from './models/Beans'
import { Kettle } from './models/Kettle'
import { PourOver, CARAFE_LEVEL } from './models/Dripper'
import { Mug } from './models/Mug'
import { Steam } from './models/Steam'
import { Stream } from './models/Stream'

const FOV = 30
const damp = THREE.MathUtils.damp

/** Layout derived from the viewport: camera distance, station spacing, framing offsets. */
function layout(w: number, h: number) {
  const aspect = w / h
  const portrait = aspect < 0.9
  const D = portrait ? 9.6 : aspect < 1.25 ? 8.4 : 7.2
  const SP = 2 * D * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) // world height of one screen
  return { D, SP, portrait, offX: portrait ? 0 : -w * 0.2, offY: portrait ? -h * 0.15 : 0 }
}

// pour station layout (station-local)
const CARAFE_Y = -1.62
const CARAFE_S = 0.9
const GRIND_S = 0.86
const DRIP_BASE_Y = CARAFE_Y + 0.98 * CARAFE_S
const BED_TOP_Y = DRIP_BASE_Y + 0.55 * CARAFE_S
const KETTLE_REST = new THREE.Vector3(1.2, 0.62, -0.1)

export function StoryScene() {
  const cam = useRef<THREE.PerspectiveCamera>(null!)
  const grind = useRef<THREE.Group>(null!)
  const pour = useRef<THREE.Group>(null!)
  const sip = useRef<THREE.Group>(null!)
  const kettle = useRef<THREE.Group>(null!)
  const kettlePivot = useRef<THREE.Group>(null!)
  const mug = useRef<THREE.Group>(null!)
  const tip = useRef<THREE.Object3D>(null!)
  const size = useThree((s) => s.size)
  const L = useRef(layout(size.width, size.height))
  const smooth = useRef({ crane: 0, dolly: 0, orbit: 0, px: 0, py: 0, kIn: 0, kTilt: 0, mugIn: 0, mugSpin: 0 })
  const tmp = useRef(new THREE.Vector3()).current
  const spout = useRef(new THREE.Vector3()).current

  useFrame((state, dt) => {
    const l = (L.current = layout(state.size.width, state.size.height))
    const s = smooth.current
    // light damping on top of the scroll smoothing: keeps scrub precise but silky
    s.crane = damp(s.crane, story.crane, 7, dt)
    s.dolly = damp(s.dolly, story.dolly, 4, dt)
    s.orbit = damp(s.orbit, story.orbit, 4, dt)
    s.px = damp(s.px, story.px, 2.5, dt)
    s.py = damp(s.py, story.py, 2.5, dt)
    s.kIn = damp(s.kIn, story.kettleIn, 5, dt)
    s.kTilt = damp(s.kTilt, story.kettleTilt, 5, dt)
    s.mugIn = damp(s.mugIn, story.mugIn, 5, dt)
    s.mugSpin = damp(s.mugSpin, story.mugSpin, 4, dt)

    // stations, one screen apart so they travel with their DOM sections
    grind.current.position.y = 0
    pour.current.position.y = -l.SP
    sip.current.position.y = -2 * l.SP
    const scale = l.portrait ? 0.82 : 1
    grind.current.scale.setScalar(scale)
    pour.current.scale.setScalar(scale)
    sip.current.scale.setScalar(scale)
    grind.current.visible = s.crane < 1.25
    pour.current.visible = s.crane > 0.05 && s.crane < 2.1
    sip.current.visible = s.crane > 1.05

    // camera: crane down between stations, dolly in, orbit + pointer parallax
    const c = cam.current
    const y = -s.crane * l.SP
    const Z = l.D * (1 - s.dolly * 0.2)
    const o = s.orbit + s.px * 0.07
    const lift = 0.55 + Math.max(0, s.crane - 1) * 1.1
    c.position.set(Math.sin(o) * Z, y + lift + s.py * 0.15, Math.cos(o) * Z)
    c.lookAt(0, y + 0.08 + s.py * 0.04, 0)
    c.setViewOffset(state.size.width, state.size.height, l.offX, l.offY, state.size.width, state.size.height)

    // kettle: glides in from the top right, then tips to pour
    const kIn = s.kIn
    kettle.current.position.set(
      KETTLE_REST.x + (1 - kIn) * 2.2,
      KETTLE_REST.y + (1 - kIn) * 1.6,
      KETTLE_REST.z,
    )
    kettle.current.rotation.z = (1 - kIn) * -0.35
    kettlePivot.current.rotation.z = s.kTilt * 0.62

    // mug rises into frame and turns to show its glaze
    const m = mug.current
    m.position.y = -1.3 - (1 - s.mugIn) * 2.6
    m.rotation.y = -0.55 + (1 - s.mugIn) * -1.6 + s.mugSpin
    m.rotation.z = (1 - s.mugIn) * 0.25
  })

  const time = () => performance.now() / 1000
  const sp = () => L.current.SP
  const sc = () => (L.current.portrait ? 0.82 : 1)
  // on portrait the headline sits above the grinder: start the beans just above the hopper
  const feedTop = () => (L.current.portrait ? 2.1 : 3.6)

  return (
    <>
      <PerspectiveCamera ref={cam} makeDefault fov={FOV} near={0.1} far={60} position={[0, 0, 7]} />
      <Studio />

      {/* ───────── GRIND ───────── */}
      <group ref={grind}>
        <group position={[0, -0.05, 0]} scale={GRIND_S}>
          <Grinder />
          <Blob size={2.6} y={-1.585} stretch={1.2} opacity={0.75} />
        </group>
      </group>
      {/* beans dropping into the hopper (world space, follow the grind station scale) */}
      <BeanStream
        count={28}
        seed={9}
        from={() => tmp.set(0, feedTop() * sc(), 0)}
        fall={() => feedTop() * sc() - (1.02 * GRIND_S - 0.05) * sc()}
        spread={0.55}
        size={0.085 * 1.05}
        phase={() => story.progress * 26 + time() * 0.06}
        amount={() => story.hopperFeed}
        speed={1.1}
      />
      {/* beans leaving the spout and falling across the section boundary into the dripper */}
      <BeanStream
        count={70}
        seed={4}
        from={() => spout.set(GRINDER_SPOUT.x, (GRINDER_SPOUT.y * GRIND_S - 0.05) * sc(), GRINDER_SPOUT.z * GRIND_S * sc())}
        fall={() => (GRINDER_SPOUT.y * GRIND_S - 0.05) * sc() + sp() - BED_TOP_Y * sc()}
        spread={0.22}
        size={0.085}
        phase={() => story.progress * 22 + time() * 0.05}
        amount={() => story.grindFlow}
        speed={0.9}
        fanOut={0.8}
      />

      {/* ───────── POUR ───────── */}
      <group ref={pour}>
        <group position={[0, CARAFE_Y, 0]} scale={CARAFE_S}>
          <PourOver />
        </group>
        <Blob size={2.4} y={CARAFE_Y - 0.01} opacity={0.55} />
        <group ref={kettle}>
          <group ref={kettlePivot} position={[0, 0.55, 0]}>
            <group position={[0, -0.55, 0]} rotation={[0, Math.PI, 0]} scale={0.72}>
              <Kettle ref={tip} />
            </group>
          </group>
        </group>
        <Steam position={[0, BED_TOP_Y - 0.1, 0]} width={1.2} height={2.4} opacity={() => story.pourSteam * 0.9} seed={2} />
        <Steam position={[0.05, CARAFE_Y + 0.3, 0.3]} width={0.8} height={1.4} layers={2} opacity={() => story.fill * story.pourSteam * 0.35} seed={8} />
      </group>
      {/* kettle → dripper water stream */}
      <Stream
        update={(p0, p1, p2) => {
          tip.current.getWorldPosition(p0)
          const ps = pour.current
          const s = ps.scale.x
          p2.set(0.02, ps.position.y + (BED_TOP_Y - 0.05) * s, 0)
          p1.set(p0.x - 0.12 * s, p0.y - 0.08 * s, p0.z * 0.5)
          const on = story.stream
          return { head: Math.min(1, on * 1.6), tail: Math.max(0, (on - 1) * 0) + (on < 0.02 ? 1 : 0) }
        }}
      />
      {/* dripper → carafe drip */}
      <Stream
        color="#5a2a12"
        r0={0.012}
        r1={0.009}
        opacity={1.6}
        update={(p0, p1, p2) => {
          const ps = pour.current
          const s = ps.scale.x
          const yb = ps.position.y + (DRIP_BASE_Y + 0.02) * s
          p0.set(0, yb, 0)
          p2.set(0, ps.position.y + (CARAFE_Y + CARAFE_LEVEL(story.fill) * CARAFE_S) * s, 0)
          p1.copy(p0).lerp(p2, 0.5)
          const on = story.bloom > 0.4 && story.fill > 0.01 && story.fill < 0.99 ? 1 : 0
          return { head: on, tail: on ? 0 : 1 }
        }}
      />

      {/* ───────── SIP ───────── */}
      <group ref={sip}>
        <group ref={mug} scale={0.86}>
          <Mug />
          <Blob size={2.1} y={0.002} stretch={1.25} opacity={0.7} />
        </group>
        <Steam position={[0, -0.25, 0]} width={1.1} height={2.6} opacity={() => story.sipSteam} seed={5} />
      </group>
    </>
  )
}
