import * as THREE from 'three'

const cache = new Map<string, THREE.BufferGeometry>()
export const memoGeo = <T extends THREE.BufferGeometry>(key: string, make: () => T): T => {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key) as T
}

/** A roasted coffee bean: flattened ellipsoid with an S-shaped centre crease. Length ≈ 1. */
export function beanGeometry() {
  return memoGeo('bean', () => {
    const g = new THREE.SphereGeometry(0.5, 28, 20)
    const p = g.attributes.position as THREE.BufferAttribute
    const colors = new Float32Array(p.count * 3)
    const v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      // proportions: length (x) 1, width (y) 0.72, thickness (z) 0.52
      let x = v.x
      let y = v.y * 0.72
      let z = v.z * 0.52
      // flat face on +z
      if (z > 0) z *= 0.5
      // crease along x on the flat face, slightly S-curved
      const cy = 0.045 * Math.sin(x * 7.5)
      const d = y - cy
      const crease = Math.exp(-(d * d) / 0.0016) * (z > 0 ? 1 : 0) * (1 - Math.pow(Math.abs(x) * 2, 4))
      z -= crease * 0.085
      // asymmetric ends
      y *= 1 - 0.08 * x
      p.setXYZ(i, x, y, z)
      const c = 1 - crease * 0.55
      colors[i * 3] = c * (1 + crease * 0.9)
      colors[i * 3 + 1] = c * (1 + crease * 0.6)
      colors[i * 3 + 2] = c
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    g.computeVertexNormals()
    return g
  })
}

/** Smooth a polyline profile with a Catmull-Rom spline (keeps sharp ends). */
export function smoothProfile(pts: [number, number][], samples = 64) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal')
  return curve.getPoints(samples).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y))
}

export function lathe(key: string, pts: [number, number][], opts: { samples?: number; segments?: number; smooth?: boolean } = {}) {
  return memoGeo(key, () => {
    const prof = opts.smooth === false ? pts.map(([x, y]) => new THREE.Vector2(x, y)) : smoothProfile(pts, opts.samples ?? 64)
    const g = new THREE.LatheGeometry(prof, opts.segments ?? 64)
    g.computeVertexNormals()
    return g
  })
}

/**
 * Hollow vessel: outer profile from base to rim, then back down the inside
 * offset by `wall`. Gives real thickness at the lip.
 */
export function vessel(key: string, outer: [number, number][], wall: number, opts: { segments?: number; floor?: number } = {}) {
  return memoGeo(key, () => {
    const o = smoothProfile(outer, 60)
    const inner: THREE.Vector2[] = []
    for (let i = o.length - 1; i >= 0; i--) {
      const a = o[Math.max(0, i - 1)]
      const b = o[Math.min(o.length - 1, i + 1)]
      const t = new THREE.Vector2(b.x - a.x, b.y - a.y).normalize()
      const n = new THREE.Vector2(-t.y, t.x) // inward
      const p = o[i].clone().addScaledVector(n, wall)
      if (p.y < (opts.floor ?? wall)) p.y = opts.floor ?? wall
      inner.push(new THREE.Vector2(Math.max(0, p.x), p.y))
    }
    // round lip
    const rim = o[o.length - 1]
    const lip: THREE.Vector2[] = []
    const innerTop = inner[0]
    for (let k = 1; k < 6; k++) {
      const a = (k / 6) * Math.PI
      const cx = (rim.x + innerTop.x) / 2
      const r = Math.abs(rim.x - innerTop.x) / 2
      lip.push(new THREE.Vector2(cx + Math.cos(a) * r, rim.y + Math.sin(a) * r * 0.9))
    }
    inner.push(new THREE.Vector2(0, inner[inner.length - 1].y))
    const prof = [new THREE.Vector2(0, o[0].y), ...o, ...lip, ...inner]
    const g = new THREE.LatheGeometry(prof, opts.segments ?? 72)
    g.computeVertexNormals()
    return g
  })
}

/** Tube along a curve with per-ring radius (tapered spouts, handles). */
export function taperedTube(key: string, points: THREE.Vector3[], radius: (t: number) => number, tubular = 64, radial = 16) {
  return memoGeo(key, () => {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal')
    const g = new THREE.TubeGeometry(curve, tubular, 1, radial, false)
    const p = g.attributes.position as THREE.BufferAttribute
    const frames = curve.computeFrenetFrames(tubular, false)
    void frames
    const v = new THREE.Vector3()
    const c = new THREE.Vector3()
    for (let i = 0; i <= tubular; i++) {
      const t = i / tubular
      curve.getPointAt(t, c)
      const r = radius(t)
      for (let j = 0; j <= radial; j++) {
        const idx = i * (radial + 1) + j
        v.fromBufferAttribute(p, idx).sub(c).multiplyScalar(r).add(c)
        p.setXYZ(idx, v.x, v.y, v.z)
      }
    }
    g.computeVertexNormals()
    return g
  })
}

/** Liquid volume filling a lathe profile up to height h (rebuilt on change). */
export function liquidVolume(profile: [number, number][], h: number, segments = 48) {
  const prof = smoothProfile(profile, 48).filter((p) => p.y <= h)
  if (prof.length === 0) return null
  const last = prof[prof.length - 1]
  // interpolate radius at h
  const all = smoothProfile(profile, 48)
  let rAtH = last.x
  for (let i = 1; i < all.length; i++) {
    if (all[i].y >= h) {
      const a = all[i - 1]
      const b = all[i]
      const t = (h - a.y) / Math.max(1e-5, b.y - a.y)
      rAtH = a.x + (b.x - a.x) * t
      break
    }
  }
  const pts = [new THREE.Vector2(0, all[0].y), ...prof, new THREE.Vector2(rAtH, h), new THREE.Vector2(0, h)]
  const g = new THREE.LatheGeometry(pts, segments)
  g.computeVertexNormals()
  return g
}

/** Closed band of liquid between heights a and b inside a lathe profile (layered drinks). */
export function liquidBand(profile: [number, number][], a: number, b: number, segments = 48) {
  const all = smoothProfile(profile, 64)
  const rAt = (h: number) => {
    for (let i = 1; i < all.length; i++) {
      if (all[i].y >= h) {
        const p = all[i - 1]
        const q = all[i]
        return p.x + (q.x - p.x) * ((h - p.y) / Math.max(1e-5, q.y - p.y))
      }
    }
    return all[all.length - 1].x
  }
  const mid = all.filter((p) => p.y > a && p.y < b)
  const pts = [new THREE.Vector2(0, a), new THREE.Vector2(rAt(a), a), ...mid, new THREE.Vector2(rAt(b), b), new THREE.Vector2(0, b)]
  const g = new THREE.LatheGeometry(pts, segments)
  g.computeVertexNormals()
  return g
}
