import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'
import { ROOMS, roomAt } from '../data/world'
import { ANCHORS, focusPose } from '../lib/anchors'
import { useStore, fx, reducedMotion } from '../store'
import { sfx } from '../lib/audio'

const V = (a) => new THREE.Vector3(...a)
const EYE = 1.85

export const INTRO_START = { pos: [0, 4.6, 50], target: [0, 6.2, 14] }

function centerOf(id) {
  const [x0, x1, z0, z1] = ROOMS[id].bounds
  if (id === 'gallery') return new THREE.Vector3(0, 1.7, -1.5)
  if (id === 'entrance') return new THREE.Vector3(0, 3, 14)
  return new THREE.Vector3((x0 + x1) / 2, 1.6, (z0 + z1) / 2)
}

// The two points either side of a room's doorway, so flights pass through doors instead of walls.
function doorPoints(id) {
  const r = ROOMS[id]
  const [dx, dz] = r.door
  const [x0, x1, z0, z1] = r.bounds
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  let dir
  if (id === 'entrance') dir = [0, 1]
  else if (Math.abs(dx - x0) < 0.01 || Math.abs(dx - x1) < 0.01) dir = [Math.sign(cx - dx), 0]
  else dir = [0, Math.sign(cz - dz)]
  return {
    inside: new THREE.Vector3(dx + dir[0] * 2, EYE, dz + dir[1] * 2),
    outside: new THREE.Vector3(dx - dir[0] * 2.2, EYE, dz - dir[1] * 2.2),
  }
}

function route(fromPos, fromRoom, toRoom, endPos) {
  const pts = [fromPos.clone()]
  if (fromRoom !== toRoom) {
    if (fromRoom !== 'gallery') {
      const d = doorPoints(fromRoom)
      pts.push(d.inside, d.outside)
    }
    if (toRoom !== 'gallery') {
      const d = doorPoints(toRoom)
      pts.push(d.outside, d.inside)
    }
  } else if (fromPos.distanceTo(endPos) > 7) {
    const mid = fromPos.clone().lerp(endPos, 0.5)
    mid.y += 0.6
    pts.push(mid)
  }
  pts.push(endPos.clone())
  // drop points that are almost on top of each other
  return pts.filter((p, i) => i === 0 || p.distanceTo(pts[i - 1]) > 0.3)
}

function clampToRoom(v, id, margin = 0.55) {
  const r = ROOMS[id]
  if (!r) return v
  const [x0, x1, z0, z1] = r.bounds
  v.x = THREE.MathUtils.clamp(v.x, x0 + margin, x1 - margin)
  v.z = THREE.MathUtils.clamp(v.z, z0 + margin, z1 - margin)
  v.y = THREE.MathUtils.clamp(v.y, 0.45, r.height - 0.5)
  return v
}

function isPortrait(size) {
  return size.width < 760 && size.height > size.width
}

export function CameraRig() {
  const { camera, gl, size } = useThree()
  const controls = useRef()
  const flight = useRef(null)
  const base = useRef({ pos: V(INTRO_START.pos), target: V(INTRO_START.target) })
  const look = useRef(V(INTRO_START.target))
  const mode = useStore((s) => s.mode)
  const phase = useStore((s) => s.phase)
  const request = useStore((s) => s.request)
  const focused = useStore((s) => s.focused)
  const sizeRef = useRef(size)
  sizeRef.current = size

  // ---------- flights ----------
  const fly = (points, endTarget, { duration, onDone, ease = 'power2.inOut', startLook } = {}) => {
    flight.current?.kill()
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5)
    const len = curve.getLength()
    const dur = reducedMotion ? 0.6 : duration ?? THREE.MathUtils.clamp(1.3 + len * 0.17, 1.4, 5.5)
    const from = (startLook || look.current).clone()
    const st = useStore.getState()
    st.setTravelling(true)
    if (controls.current) controls.current.enabled = false
    const o = { t: 0 }
    const p = new THREE.Vector3()
    const ahead = new THREE.Vector3()
    const lk = new THREE.Vector3()
    flight.current = gsap.to(o, {
      t: 1,
      duration: dur,
      ease,
      onUpdate: () => {
        const t = o.t
        curve.getPointAt(t, p)
        camera.position.copy(p)
        curve.getPointAt(Math.min(1, t + 0.08), ahead)
        ahead.sub(p)
        if (ahead.lengthSq() < 1e-6) ahead.copy(endTarget).sub(p)
        ahead.y *= 0.3
        ahead.normalize().multiplyScalar(5).add(p)
        ahead.y = p.y - 0.15
        const w0 = 1 - THREE.MathUtils.smoothstep(t, 0, 0.3)
        const w1 = THREE.MathUtils.smoothstep(t, 0.45, 1)
        lk.copy(ahead).lerp(from, w0).lerp(endTarget, w1)
        look.current.copy(lk)
        camera.lookAt(lk)
      },
      onComplete: () => {
        flight.current = null
        base.current.pos.copy(camera.position)
        base.current.target.copy(endTarget)
        look.current.copy(endTarget)
        useStore.getState().setTravelling(false)
        onDone?.()
        syncControls()
      },
    })
  }

  const syncControls = () => {
    const c = controls.current
    if (!c) return
    const s = useStore.getState()
    const free = s.mode === 'free' && !s.focused && s.phase === 'explore' && !flight.current
    c.enabled = free
    if (free) {
      // orbit around the room's focal point (or the last inspected product)
      const t = base.current.orbit || centerOf(s.room)
      c.target.copy(t)
      c.update()
    }
  }

  // wider lens on portrait screens
  useEffect(() => {
    camera.fov = size.width / size.height < 0.8 ? 64 : 50
    camera.updateProjectionMatrix()
  }, [size, camera])

  // ---------- intro ----------
  useEffect(() => {
    if (phase === 'loading' || phase === 'intro') {
      camera.position.set(...INTRO_START.pos)
      look.current.set(...INTRO_START.target)
      camera.lookAt(look.current)
      base.current = { pos: V(INTRO_START.pos), target: V(INTRO_START.target) }
    }
    if (phase === 'entering') {
      const g = ROOMS.gallery.view
      const pts = [V([0, 4.2, 44]), V([0, 2.8, 30]), V([0, 2.05, 20.5]), V([0, 1.9, 16]), V([0, 1.95, 12.6]), V(g.pos)]
      // pause in front of the doors so they visibly open
      const st = useStore.getState()
      st.setRoom('entrance')
      fx.forceDoors = 0
      const tl = gsap.timeline()
      tl.call(() => fly(pts.slice(0, 3).concat([V([0, 2.0, 19.5])]), V([0, 4.4, 14]), { duration: reducedMotion ? 0.5 : 4.2, ease: 'power1.inOut' }))
      tl.call(() => { fx.forceDoors = 1; sfx('door') }, null, reducedMotion ? 0.5 : 3.9)
      tl.call(
        () =>
          fly([V([0, 2.0, 19.5]), V([0, 1.9, 16]), V([0, 1.95, 12.6]), V(g.pos)], V(g.target), {
            duration: reducedMotion ? 0.6 : 3.6,
            ease: 'power2.inOut',
            onDone: () => {
              fx.forceDoors = undefined
              const s = useStore.getState()
              s.setRoom('gallery')
              s.setPhase('explore')
              s.markIntroSeen()
            },
          }),
        null,
        reducedMotion ? 0.8 : 5.0,
      )
      return () => tl.kill()
    }
    if (phase === 'explore' && !flight.current && base.current.pos.z > 40) {
      // skipped intro or returning visitor: start inside the gallery
      const g = ROOMS.gallery.view
      flight.current?.kill()
      fx.forceDoors = undefined
      camera.position.set(...g.pos)
      look.current.set(...g.target)
      base.current = { pos: V(g.pos), target: V(g.target) }
      camera.lookAt(look.current)
      useStore.getState().setRoom('gallery')
      useStore.getState().setTravelling(false)
      syncControls()
    }
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- navigation requests ----------
  useEffect(() => {
    if (!request || phase !== 'explore') return
    const st = useStore.getState()
    const fromRoom = roomAt(camera.position.x, camera.position.z) || st.room
    if (request.kind === 'room') {
      const id = request.id
      const r = ROOMS[id]
      let endPos = V(r.view.pos)
      let endTarget = V(r.view.target)
      base.current.orbit = null
      if (request.fromFocus && st.mode === 'free' && st.lastFocused) {
        const a = ANCHORS[st.lastFocused]
        endTarget = V(a.center)
        endPos = clampToRoom(V(a.center).add(V(a.front).multiplyScalar(2.6)).setY(EYE), a.room, 0.8)
        base.current.orbit = endTarget.clone()
      }
      if (request.fromFocus && st.mode === 'guided' && st.lastFocused) {
        const a = ANCHORS[st.lastFocused]
        if (a.room !== id) {
          endPos = V(ROOMS[a.room].view.pos)
          endTarget = V(ROOMS[a.room].view.target)
        }
      }
      const targetRoom = roomAt(endPos.x, endPos.z) || id
      fly(route(camera.position, fromRoom, targetRoom, endPos), endTarget, {
        onDone: () => useStore.getState().setRoom(targetRoom),
      })
      if (!request.fromFocus) st.setRoom(id)
    }
    if (request.kind === 'product') {
      const a = ANCHORS[request.id]
      fx.zoom = 1
      fx.spinVel = 0
      fx.tilt = 0
      const pose = focusPose(request.id, 1, isPortrait(sizeRef.current))
      useStore.setState({ lastFocused: request.id })
      fly(route(camera.position, fromRoom, a.room, V(pose.pos)), V(pose.target), {
        onDone: () => useStore.getState().setRoom(a.room),
        ease: 'power3.inOut',
      })
      st.setRoom(a.room)
    }
  }, [request]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    syncControls()
  }, [mode, focused]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- input: parallax, product rotation, zoom, keyboard walking ----------
  useEffect(() => {
    const el = gl.domElement
    const pointers = new Map()
    let pinch = 0
    const onMove = (e) => {
      fx.pointer = [(e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1]
      const prev = pointers.get(e.pointerId)
      if (!prev) return
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (!useStore.getState().focused || flight.current) return
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (pinch) fx.zoom = THREE.MathUtils.clamp(fx.zoom * (pinch / d), 0.55, 1.6)
        pinch = d
        return
      }
      const dx = e.clientX - prev.x
      const dy = e.clientY - prev.y
      fx.spinVel += dx * 0.9
      fx.tilt = THREE.MathUtils.clamp(fx.tilt + dy * 0.004, -0.45, 0.45)
    }
    const onDown = (e) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      pinch = 0
    }
    const onUp = (e) => {
      pointers.delete(e.pointerId)
      pinch = 0
      if (pointers.size === 0) fx.tilt = 0
    }
    const onWheel = (e) => {
      if (!useStore.getState().focused) return
      e.preventDefault()
      fx.zoom = THREE.MathUtils.clamp(fx.zoom * (1 + e.deltaY * 0.0012), 0.55, 1.6)
    }
    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      el.removeEventListener('wheel', onWheel)
    }
  }, [gl])

  const keys = useRef({})
  useEffect(() => {
    const down = (e) => {
      if (e.target.closest?.('input, textarea')) return
      keys.current[e.code] = true
    }
    const up = (e) => (keys.current[e.code] = false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  const tmp = useRef({ v: new THREE.Vector3(), f: new THREE.Vector3(), r: new THREE.Vector3(), p: new THREE.Vector3(), t: new THREE.Vector3() }).current

  useFrame((state, dt) => {
    if (flight.current) return
    const st = useStore.getState()
    if (st.phase === 'loading' || st.phase === 'intro') {
      // slow breathing drift outside the boutique
      const t = state.clock.elapsedTime
      camera.position.set(INTRO_START.pos[0] + Math.sin(t * 0.1) * 0.6, INTRO_START.pos[1] + Math.sin(t * 0.17) * 0.15, INTRO_START.pos[2])
      camera.lookAt(look.current)
      return
    }
    if (st.phase !== 'explore') return

    if (st.focused) {
      const pose = focusPose(st.focused, fx.zoom, isPortrait(sizeRef.current))
      tmp.p.set(...pose.pos)
      tmp.t.set(...pose.target)
      camera.position.lerp(tmp.p, 1 - Math.exp(-dt * 4))
      look.current.lerp(tmp.t, 1 - Math.exp(-dt * 4))
      camera.lookAt(look.current)
      return
    }

    if (st.mode === 'guided') {
      // gentle parallax around the curated viewpoint
      const [px, py] = fx.pointer
      tmp.f.copy(base.current.target).sub(base.current.pos).normalize()
      tmp.r.crossVectors(tmp.f, camera.up).normalize()
      tmp.p.copy(base.current.pos).addScaledVector(tmp.r, px * 0.35).addScaledVector(camera.up, py * 0.15)
      camera.position.lerp(tmp.p, 1 - Math.exp(-dt * 2.5))
      look.current.lerp(base.current.target, 1 - Math.exp(-dt * 3))
      camera.lookAt(look.current)
      return
    }

    // free exploration: keyboard walking, orbit target follows
    const c = controls.current
    if (!c) return
    const k = keys.current
    const fwd = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0)
    const side = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0)
    if (fwd || side) {
      camera.getWorldDirection(tmp.f)
      tmp.f.y = 0
      tmp.f.normalize()
      tmp.r.crossVectors(tmp.f, camera.up).normalize()
      tmp.v.set(0, 0, 0).addScaledVector(tmp.f, fwd).addScaledVector(tmp.r, side).normalize().multiplyScalar(dt * 3.2)
      tmp.t.copy(c.target).add(tmp.v)
      clampToRoom(tmp.t, st.room, 1.2)
      tmp.v.copy(tmp.t).sub(c.target)
      c.target.add(tmp.v)
      camera.position.add(tmp.v)
    }
    clampToRoom(camera.position, st.room)
    look.current.copy(c.target)
  })

  const maxDist = (() => {
    const r = ROOMS[useStore.getState().room]
    if (!r) return 12
    const [x0, x1, z0, z1] = r.bounds
    return Math.max(x1 - x0, z1 - z0) * 0.55
  })()

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enabled={false}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.55}
      zoomSpeed={0.7}
      minDistance={1}
      maxDistance={maxDist}
      minPolarAngle={0.35}
      maxPolarAngle={1.68}
      onChange={() => {
        const s = useStore.getState()
        if (s.mode === 'free' && !flight.current && !s.focused) clampToRoom(camera.position, s.room)
      }}
    />
  )
}
