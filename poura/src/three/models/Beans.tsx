import * as THREE from 'three'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { beanGeometry } from '../geometry'
import { beanMaterial } from '../common'
import { rng } from '../textures'

const dummy = new THREE.Object3D()

/** Static pile of beans packed into a cone/cylinder volume (hopper, spills). */
export function BeanPile({
  count = 200,
  y0 = 0,
  y1 = 1,
  r0 = 0.3,
  r1 = 0.5,
  size = 0.085,
  seed = 1,
  mound = 0.12,
}: {
  count?: number
  y0?: number
  y1?: number
  r0?: number
  r1?: number
  size?: number
  seed?: number
  mound?: number
}) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  useLayoutEffect(() => {
    const r = rng(seed)
    for (let i = 0; i < count; i++) {
      const h = Math.pow(r(), 0.8)
      const y = y0 + h * (y1 - y0)
      const rad = (r0 + (r1 - r0) * h) * 0.92
      const a = r() * Math.PI * 2
      const d = Math.sqrt(r()) * rad
      const top = y + (1 - d / rad) * mound * h
      dummy.position.set(Math.cos(a) * d, top, Math.sin(a) * d)
      dummy.rotation.set(r() * 6.28, r() * 6.28, r() * 6.28)
      const s = size * (0.85 + r() * 0.3)
      dummy.scale.setScalar(s)
      dummy.updateMatrix()
      ref.current.setMatrixAt(i, dummy.matrix)
    }
    ref.current.instanceMatrix.needsUpdate = true
  }, [count, y0, y1, r0, r1, size, seed, mound])
  return <instancedMesh ref={ref} args={[beanGeometry(), beanMaterial(), count]} frustumCulled={false} />
}

/**
 * A falling stream of beans whose positions are a pure function of a phase
 * value. Driving the phase from scroll makes the beans fall when you scroll,
 * slow to a hover when you stop, and rise back up when you scroll back.
 */
export function BeanStream({
  count = 60,
  from,
  fall,
  spread = 0.25,
  size = 0.09,
  seed = 5,
  phase,
  amount,
  speed = 1,
  fanOut = 1,
}: {
  count?: number
  from: THREE.Vector3 | (() => THREE.Vector3)
  fall: number | (() => number)
  spread?: number
  size?: number
  seed?: number
  phase: () => number
  amount: () => number
  speed?: number
  fanOut?: number
}) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const data = useMemo(() => {
    const r = rng(seed)
    return Array.from({ length: count }, (_, i) => ({
      off: i / count + r() * 0.02,
      sp: 0.8 + r() * 0.45,
      x: r() - 0.5,
      z: r() - 0.5,
      gate: r(),
      rot: new THREE.Euler(r() * 6, r() * 6, r() * 6),
      spin: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(14),
      s: size * (0.85 + r() * 0.3),
    }))
  }, [count, seed, size])

  useFrame(() => {
    const m = ref.current
    if (!m) return
    const a = amount()
    const ph = phase() * speed
    const o = typeof from === 'function' ? from() : from
    const H = typeof fall === 'function' ? fall() : fall
    m.visible = a > 0.001
    if (!m.visible) return
    for (let i = 0; i < data.length; i++) {
      const b = data[i]
      const t = (((ph * b.sp + b.off) % 1) + 1) % 1
      const on = b.gate < a
      const k = t * t
      const fan = (0.25 + t) * spread * fanOut
      dummy.position.set(o.x + b.x * fan, o.y - k * H, o.z + b.z * fan * 0.6)
      dummy.rotation.set(b.rot.x + b.spin.x * t, b.rot.y + b.spin.y * t, b.rot.z + b.spin.z * t)
      const edge = Math.min(1, t * 12) * Math.min(1, (1 - t) * 14)
      dummy.scale.setScalar(on ? b.s * edge : 0)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={ref} args={[beanGeometry(), beanMaterial(), count]} frustumCulled={false} />
}
