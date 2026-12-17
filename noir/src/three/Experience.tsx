import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing'
import * as THREE from 'three'
import { Car, HOTSPOTS } from './car/Car'
import { StudioEnv } from './StudioEnv'
import { Floor } from './Floor'
import { SHOTS, HOTSPOT_WINDOWS, type Shot } from './keyframes'
import { story, device } from '../lib/state'
import { clamp, smoothstep } from '../lib/math'
import { hotspotEls } from '../lib/hotspots'

const NUM_KEYS = ['fov', 'rot', 'carX', 'env', 'key', 'red', 'sweep', 'rim', 'glow', 'streak', 'spin', 'ring', 'floor'] as const
type Live = Omit<Shot, 's'>

function sample(s: number, out: Live) {
  let i = 0
  while (i < SHOTS.length - 2 && s > SHOTS[i + 1].s) i++
  const a = SHOTS[i]
  const b = SHOTS[i + 1]
  const t = smoothstep(0, 1, clamp((s - a.s) / (b.s - a.s)))
  for (let j = 0; j < 3; j++) {
    out.cam[j] = a.cam[j] + (b.cam[j] - a.cam[j]) * t
    out.tgt[j] = a.tgt[j] + (b.tgt[j] - a.tgt[j]) * t
  }
  for (const key of NUM_KEYS) out[key] = a[key] + (b[key] - a[key]) * t
}

function Rig() {
  const { camera, scene } = useThree()
  const cam = camera as THREE.PerspectiveCamera
  const car = useRef<THREE.Group>(null)
  const sweepLight = useRef<THREE.SpotLight>(null)
  const rimLight = useRef<THREE.SpotLight>(null)
  const keyLight = useRef<THREE.SpotLight>(null)
  const ring = useRef<THREE.Mesh>(null)
  const ringLight = useRef<THREE.PointLight>(null)
  const glow = useRef(1)
  const spin = useRef(0)
  const streakAmt = useRef(0)
  const floorAmt = useRef(0)

  const target = useMemo<Live>(() => ({ ...SHOTS[0], cam: [...SHOTS[0].cam], tgt: [...SHOTS[0].tgt] }), [])
  const live = useMemo<Live>(() => ({ ...SHOTS[0], cam: [...SHOTS[0].cam], tgt: [...SHOTS[0].tgt] }), [])
  const look = useMemo(() => new THREE.Vector3(), [])
  const v = useMemo(() => new THREE.Vector3(), [])
  const ptr = useRef({ x: 0, y: 0 })
  const first = useRef(true)
  const lastS = useRef(0)

  useFrame((state, dt) => {
    const d = Math.min(dt, 0.05)
    sample(story.s, target)
    // Cuts behind opaque scenes snap; everything else glides.
    // ...and so do big jumps (menu / rail navigation), so no stale streaks linger.
    const snap = first.current || story.canvasCovered || Math.abs(story.s - lastS.current) > 0.3
    first.current = false
    lastS.current = story.s
    const k = snap ? 1 : 1 - Math.exp(-d * 5)
    for (let j = 0; j < 3; j++) {
      live.cam[j] += (target.cam[j] - live.cam[j]) * k
      live.tgt[j] += (target.tgt[j] - live.tgt[j]) * k
    }
    for (const key of NUM_KEYS) live[key] += (target[key] - live[key]) * k

    // subtle pointer parallax (desktop only)
    if (!device.touch && !device.reducedMotion) {
      ptr.current.x += (story.pointer.x - ptr.current.x) * (1 - Math.exp(-d * 3))
      ptr.current.y += (story.pointer.y - ptr.current.y) * (1 - Math.exp(-d * 3))
    }
    const time = state.clock.elapsedTime
    const breathe = device.reducedMotion ? 0 : Math.sin(time * 0.35) * 0.06
    cam.position.set(live.cam[0] + ptr.current.x * 0.35, live.cam[1] + ptr.current.y * 0.18 + breathe, live.cam[2])
    look.set(live.tgt[0], live.tgt[1], live.tgt[2])
    cam.lookAt(look)
    // Shots are framed for a ~16:10 screen; on narrower screens widen the
    // vertical FOV so the car keeps (most of) its horizontal framing.
    const aspect = state.size.width / state.size.height
    let fov = live.fov
    if (aspect < 1.6) {
      const half = THREE.MathUtils.degToRad(fov / 2)
      fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(half) * Math.pow(1.6 / aspect, 0.82)))
    }
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov
      cam.updateProjectionMatrix()
    }

    if (car.current) {
      car.current.rotation.y = live.rot
      // road vibration when at speed
      const shake = live.streak > 0.2 && !device.reducedMotion ? Math.sin(time * 40) * 0.004 * live.streak : 0
      car.current.position.set(live.carX, shake, 0)
    }
    scene.environmentIntensity = live.env
    glow.current = live.glow
    spin.current = live.spin
    streakAmt.current = live.streak
    floorAmt.current = live.floor

    if (sweepLight.current) {
      const a = live.sweep * 1.3 + (device.reducedMotion ? 0 : Math.sin(time * 0.5) * 0.12)
      sweepLight.current.position.set(Math.sin(a) * 6.5, 3.6, Math.cos(a) * 6.5)
      sweepLight.current.intensity = live.red * 55
    }
    if (rimLight.current) rimLight.current.intensity = live.rim * 70
    if (keyLight.current) keyLight.current.intensity = live.key * 60
    if (ring.current) {
      ring.current.visible = live.ring > 0.01
      ;(ring.current.material as THREE.MeshBasicMaterial).color.setRGB(3.2 * live.ring, 0.25 * live.ring, 0.35 * live.ring)
      ring.current.lookAt(cam.position.x, 2.2, cam.position.z)
    }
    if (ringLight.current) ringLight.current.intensity = live.ring * 40

    // project hotspot anchors to the DOM labels (no React re-render)
    if (car.current) {
      car.current.updateMatrixWorld()
      const w = state.size.width
      const h = state.size.height
      for (const hs of HOTSPOTS) {
        const el = hotspotEls.get(hs.id)
        if (!el) continue
        const [a, b] = HOTSPOT_WINDOWS[hs.id]
        const vis = smoothstep(a, a + 0.04, story.s) * (1 - smoothstep(b - 0.04, b, story.s))
        if (vis <= 0.001) {
          if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden'
          continue
        }
        v.copy(hs.pos).applyMatrix4(car.current.matrixWorld).project(cam)
        el.style.visibility = 'visible'
        el.style.opacity = String(vis)
        el.style.transform = `translate3d(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px, 0)`
        el.dataset.side = v.x > 0.35 ? 'left' : 'right'
      }
    }
  })

  return (
    <>
      <spotLight ref={sweepLight} angle={0.38} penumbra={1} decay={1.6} distance={30} color="#ff1428" position={[0, 2.6, 6]} />
      <spotLight ref={rimLight} angle={0.6} penumbra={1} decay={1.6} distance={30} color="#ff0a1e" position={[-5.5, 2.2, -3.5]} />
      <spotLight ref={keyLight} angle={0.55} penumbra={1} decay={1.6} distance={30} color="#ffffff" position={[3, 7, 2]} />
      <ambientLight intensity={0.03} />
      <group ref={car}>
        <Car detail={device.mobile ? 0.6 : 1} glow={glow} spin={spin} />
        <Floor reflective />
      </group>
      <mesh ref={ring} position={[-4.2, 2.3, -3.2]} visible={false}>
        <torusGeometry args={[3.1, 0.035, 12, 160]} />
        <meshBasicMaterial toneMapped={false} />
      </mesh>
      <pointLight ref={ringLight} position={[-3.6, 2.4, -2.6]} color="#ff2236" intensity={0} distance={14} />
      <Streaks amount={streakAmt} count={device.mobile ? 60 : 160} />
      <Dust count={device.mobile ? 180 : 520} />
    </>
  )
}

/** Light streaks rushing past the car in the performance scene. */
function Streaks({ amount, count }: { amount: React.RefObject<number>; count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  const data = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const far = i % 3 !== 0
        return {
          x: Math.random() * 40 - 20,
          y: far ? Math.random() * 3.5 + 0.05 : Math.random() * 0.2 + 0.02,
          z: far ? -2 - Math.random() * 8 : (Math.random() > 0.5 ? 1 : -1) * (1.6 + Math.random() * 3),
          len: 1 + Math.random() * 5,
          speed: 30 + Math.random() * 40,
          red: Math.random() > 0.35,
        }
      }),
    [count],
  )
  const m = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => {
    const c = new THREE.Color()
    data.forEach((d, i) => mesh.current!.setColorAt(i, d.red ? c.set('#ff1a30') : c.set('#ffffff')))
    mesh.current!.instanceColor!.needsUpdate = true
  }, [data])
  useFrame((_, dt) => {
    const a = amount.current ?? 0
    if (!mesh.current || !mat.current) return
    mesh.current.visible = a > 0.01
    if (!mesh.current.visible) return
    mat.current.opacity = Math.min(1, a) * 0.85
    const d = Math.min(dt, 0.05)
    data.forEach((p, i) => {
      p.x -= p.speed * d * (0.4 + a * 0.6) * (device.reducedMotion ? 0.2 : 1)
      if (p.x < -22) p.x = 22
      m.position.set(p.x, p.y, p.z)
      m.scale.set(p.len * (0.5 + a), 0.012, 1)
      m.updateMatrix()
      mesh.current!.setMatrixAt(i, m.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <planeGeometry />
      <meshBasicMaterial ref={mat} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
    </instancedMesh>
  )
}

/** Dust drifting through the light cones. */
function Dust({ count }: { count: number }) {
  const pts = useRef<THREE.Points>(null)
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const p = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      p[i * 3] = (Math.random() - 0.5) * 16
      p[i * 3 + 1] = Math.random() * 5
      p[i * 3 + 2] = (Math.random() - 0.5) * 16
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    return g
  }, [count])
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 32
    const g = c.getContext('2d')!
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    r.addColorStop(0, 'rgba(255,255,255,1)')
    r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 32, 32)
    return new THREE.CanvasTexture(c)
  }, [])
  useFrame((_, dt) => {
    if (!pts.current || device.reducedMotion) return
    pts.current.rotation.y += dt * 0.015
    pts.current.position.y = Math.sin(performance.now() * 0.0002) * 0.2
  })
  return (
    <points ref={pts} geometry={geo}>
      <pointsMaterial map={tex} size={0.035} sizeAttenuation transparent opacity={0.55} color="#ff8f96" depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  )
}

/** Render only while the canvas is actually visible. */
function Driver() {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    let raf = 0
    const loop = () => {
      if (!story.canvasCovered && document.visibilityState === 'visible') invalidate()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [invalidate])
  return null
}

export default function Experience({ onReady }: { onReady?: () => void }) {
  return (
    <Canvas
      className="!fixed inset-0"
      frameloop="demand"
      dpr={device.mobile ? [1, 1.5] : [1, 2]}
      gl={{ antialias: !device.mobile, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      camera={{ fov: 28, near: 0.1, far: 60, position: [8.4, 0.45, 5.6] }}
      onCreated={() => requestAnimationFrame(() => onReady?.())}
      aria-hidden
    >
      <color attach="background" args={['#050505']} />
      <fog attach="fog" args={['#050505', 9, 24]} />
      <StudioEnv resolution={device.mobile ? 128 : 256} />
      <Rig />
      <Driver />
      {!device.mobile && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={0.85} luminanceSmoothing={0.2} intensity={0.9} />
          <Noise opacity={0.045} premultiply />
          <Vignette offset={0.25} darkness={0.85} />
        </EffectComposer>
      )}
    </Canvas>
  )
}
