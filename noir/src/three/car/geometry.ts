import * as THREE from 'three'

/**
 * Procedural NOIR "Spectre" hypercar.
 *
 * The body is a loft: a superellipse cross-section swept along the car's
 * length (X axis, nose at +X), whose width, deck, fender and sill heights
 * come from smooth profile curves. Everything is generated once at startup,
 * so the car costs no network request and no model file.
 */

export const SPEC = {
  rearX: -2.42,
  frontX: 2.42,
  wheelR: 0.35,
  wheels: [
    { x: 1.4, z: 0.84, w: 0.27, front: true },
    { x: 1.4, z: -0.84, w: 0.27, front: true },
    { x: -1.46, z: 0.86, w: 0.33, front: false },
    { x: -1.46, z: -0.86, w: 0.33, front: false },
  ],
}

type Pts = [number, number][]

/** Monotone cubic (Fritsch–Carlson) interpolation: smooth and never overshoots. */
export function monotone(points: Pts) {
  const n = points.length
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const d: number[] = []
  const m: number[] = []
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]))
  m.push(d[0])
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2)
  m.push(d[n - 2])
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = m[i + 1] = 0
      continue
    }
    const a = m[i] / d[i]
    const b = m[i + 1] / d[i]
    const s = a * a + b * b
    if (s > 9) {
      const t = 3 / Math.sqrt(s)
      m[i] = t * a * d[i]
      m[i + 1] = t * b * d[i]
    }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0]
    if (x >= xs[n - 1]) return ys[n - 1]
    let i = 0
    while (x > xs[i + 1]) i++
    const h = xs[i + 1] - xs[i]
    const t = (x - xs[i]) / h
    const t2 = t * t
    const t3 = t2 * t
    return (
      (2 * t3 - 3 * t2 + 1) * ys[i] +
      (t3 - 2 * t2 + t) * h * m[i] +
      (-2 * t3 + 3 * t2) * ys[i + 1] +
      (t3 - t2) * h * m[i + 1]
    )
  }
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const spow = (v: number, p: number) => Math.sign(v) * Math.pow(Math.abs(v), p)

// ---- Body profiles (metres) -------------------------------------------------
const halfWidth = monotone([
  [-2.42, 0.86], [-2.2, 0.95], [-1.85, 1.0], [-1.46, 1.01], [-0.95, 0.97], [-0.45, 0.9],
  [0.2, 0.9], [0.85, 0.95], [1.4, 0.98], [1.85, 0.92], [2.2, 0.78], [2.42, 0.58],
])
/** Centre-line height: rear deck, cabin floor, hood, nose. */
const deck = monotone([
  [-2.42, 0.7], [-2.25, 0.86], [-1.8, 0.88], [-1.1, 0.84], [-0.5, 0.8],
  [0.6, 0.78], [1.1, 0.68], [1.6, 0.6], [2.05, 0.5], [2.3, 0.4], [2.42, 0.34],
])
/** Fender crown height at the flanks: haunches over both axles. */
const fender = monotone([
  [-2.42, 0.72], [-2.25, 0.9], [-1.8, 0.99], [-1.46, 1.0], [-1.0, 0.93], [-0.5, 0.82],
  [0.3, 0.8], [0.9, 0.86], [1.4, 0.9], [1.85, 0.78], [2.2, 0.56], [2.42, 0.38],
])
const sill = monotone([
  [-2.42, 0.42], [-2.2, 0.3], [-1.9, 0.2], [-1.0, 0.16], [1.0, 0.16], [2.0, 0.17], [2.42, 0.24],
])

const ARCH_R = 0.44
function archHeight(x: number) {
  let h = 0
  for (const cx of [1.4, -1.46]) {
    const dx = x - cx
    if (Math.abs(dx) < ARCH_R) h = Math.max(h, SPEC.wheelR + Math.sqrt(ARCH_R * ARCH_R - dx * dx))
  }
  return h
}

/** Rounded end-closure so the loft has no open holes at nose and tail. */
function endScale(x: number, x0: number, x1: number) {
  if ((x1 > x0 && x <= x0) || (x1 < x0 && x >= x0)) return 1
  const t = clamp((x - x0) / (x1 - x0))
  return Math.sqrt(Math.max(0, 1 - t * t))
}

function ringSamples(count: number, a: number, b: number) {
  const out: number[] = []
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1)
    out.push(a + (b - a) * (0.5 - 0.5 * Math.cos(Math.PI * t)))
  }
  return out
}

interface LoftOpts {
  xs: number[]
  around: number
  section: (x: number, u: number, v: number) => [number, number, number] // returns [x,y,z]
  color?: (x: number, u: number, v: number) => number
}

/** Indexed tube loft: rings along X, wrapped around, so normals stay smooth. */
function loft({ xs, around, section, color }: LoftOpts) {
  const pos: number[] = []
  const col: number[] = []
  for (const x of xs) {
    for (let j = 0; j < around; j++) {
      const th = (j / around) * Math.PI * 2
      const c = Math.cos(th)
      const s = Math.sin(th)
      const n = s >= 0 ? 3.2 : 6 // rounder on top, flatter belly
      const u = spow(c, 2 / n)
      const v = spow(s, 2 / n)
      const p = section(x, u, v)
      pos.push(p[0], p[1], p[2])
      if (color) {
        const k = color(x, u, v)
        col.push(k, k, k)
      }
    }
  }
  const idx: number[] = []
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < around; j++) {
      const a = i * around + j
      const b = i * around + ((j + 1) % around)
      const c2 = (i + 1) * around + j
      const d = (i + 1) * around + ((j + 1) % around)
      idx.push(a, c2, b, b, c2, d)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export function bodyGeometry(detail = 1) {
  const xs = ringSamples(Math.round(170 * detail), SPEC.rearX, SPEC.frontX)
  return loft({
    xs,
    around: Math.round(112 * detail),
    section: (x, u, v) => {
      const W = halfWidth(x)
      const au = Math.abs(u)
      const top = deck(x) + (fender(x) - deck(x)) * Math.pow(au, 2.4)
      let bottom = sill(x)
      const arch = archHeight(x)
      if (arch > 0) bottom = Math.max(bottom, bottom + (arch - bottom) * smooth(0.5, 0.78, au))
      bottom = Math.min(bottom, top - 0.07)
      const mid = bottom + (top - bottom) * 0.42
      let y = v >= 0 ? mid + v * (top - mid) : mid + v * (mid - bottom)
      // tumblehome above the beltline, tucked sills below
      let z = u * W * (1 - 0.1 * Math.max(v, 0) ** 2) * (1 - 0.07 * Math.max(-v, 0) ** 3)
      // sculpted side scallop that feeds the rear intake
      const scallop = smooth(-0.95, -0.2, x) * (1 - smooth(0.2, 1.0, x)) * Math.exp(-((v + 0.05) ** 2) / 0.08)
      z *= 1 - 0.06 * scallop * smooth(0.7, 0.95, au)
      const k = Math.min(endScale(x, 2.12, 2.43), endScale(x, -2.24, -2.43))
      z *= k
      y = mid + (y - mid) * (0.35 + 0.65 * k)
      return [x, y, z]
    },
    color: (x, u, v) => {
      // gloss-black lower aero (sills, splitter, diffuser) and the side intake
      let k = 1
      k = Math.min(k, 1 - 0.88 * smooth(-0.3, -0.5, v))
      const intake = smooth(-0.95, -0.85, x) * (1 - smooth(-0.35, -0.25, x)) * smooth(0.82, 0.9, Math.abs(u)) *
        (1 - smooth(0.25, 0.38, v)) * smooth(-0.45, -0.3, v)
      k = Math.min(k, 1 - 0.9 * intake)
      return k
    },
  })
}

const canopyW = monotone([[-1.12, 0.0], [-0.95, 0.42], [-0.5, 0.6], [0.2, 0.63], [0.75, 0.52], [1.02, 0.0]])
const canopyTop = monotone([[-1.12, 0.84], [-0.75, 1.07], [-0.2, 1.16], [0.25, 1.14], [0.7, 0.98], [1.02, 0.8]])

export function canopyGeometry() {
  const xs = ringSamples(80, -1.12, 1.02)
  return loft({
    xs,
    around: 72,
    section: (x, u, v) => {
      const W = canopyW(x)
      const base = 0.72
      const top = canopyTop(x)
      const y = v >= 0 ? base + v * (top - base) : base + v * 0.05
      return [x, y, u * W * (1 - 0.18 * Math.max(v, 0) ** 3)]
    },
  })
}

/** Shark-fin spine running from the roof to the tail. */
export function finGeometry() {
  const s = new THREE.Shape()
  s.moveTo(-0.9, 1.08)
  s.quadraticCurveTo(-1.6, 1.08, -2.18, 0.92)
  s.lineTo(-2.18, 0.84)
  s.lineTo(-0.9, 0.86)
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 24 })
  g.translate(0, 0, -0.011)
  return g
}

/** Airfoil rear wing, extruded across the car. */
export function wingGeometry() {
  const s = new THREE.Shape()
  const c = 0.42
  s.moveTo(0, 0)
  s.bezierCurveTo(c * 0.2, 0.07, c * 0.75, 0.05, c, 0.012)
  s.lineTo(c, -0.004)
  s.bezierCurveTo(c * 0.7, 0.012, c * 0.25, -0.02, 0, 0)
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.86, bevelEnabled: false, curveSegments: 20 })
  g.translate(-c, 0, -0.93)
  g.rotateZ(0.07)
  return g
}

export function wingPlateGeometry() {
  const s = new THREE.Shape()
  s.moveTo(-0.5, -0.06)
  s.lineTo(0.06, -0.02)
  s.quadraticCurveTo(0.1, 0.1, 0.0, 0.12)
  s.lineTo(-0.48, 0.1)
  s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false })
}

/** Path helpers for LED light signatures (tubes hugging the body). */
export function frontLightPath(side: 1 | -1) {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.86, 0.69, side * 0.86),
    new THREE.Vector3(2.08, 0.6, side * 0.72),
    new THREE.Vector3(2.26, 0.47, side * 0.5),
    new THREE.Vector3(2.36, 0.41, side * 0.28),
  ])
}

export function rearLightPath() {
  const pts: THREE.Vector3[] = []
  for (let i = 0; i <= 24; i++) {
    const t = i / 24
    const z = (t - 0.5) * 1.78
    const bow = 1 - (2 * t - 1) ** 2
    pts.push(new THREE.Vector3(-2.33 - bow * 0.05, 0.8 + bow * 0.012, z))
  }
  return new THREE.CatmullRomCurve3(pts)
}

/** Tyre profile lathed around the axle. */
export function tyreGeometry(width: number) {
  const r = SPEC.wheelR
  const hw = width / 2
  const pts: THREE.Vector2[] = []
  const ri = r * 0.68
  const prof: [number, number][] = [
    [ri, -hw * 0.9], [r * 0.93, -hw], [r * 0.99, -hw * 0.92], [r, -hw * 0.6], [r, hw * 0.6],
    [r * 0.99, hw * 0.92], [r * 0.93, hw], [ri, hw * 0.9],
  ]
  for (const [x, y] of prof) pts.push(new THREE.Vector2(x, y))
  const g = new THREE.LatheGeometry(pts, 64)
  g.rotateX(Math.PI / 2)
  return g
}

/** Ten twisted spokes, merged into one geometry. */
export function spokesGeometry() {
  const r = SPEC.wheelR * 0.67
  const parts: THREE.BufferGeometry[] = []
  for (let i = 0; i < 10; i++) {
    const b = new THREE.BoxGeometry(0.03, r * 0.86, 0.035)
    b.translate(0, r * 0.53, 0)
    b.rotateY(0.25)
    b.rotateZ((i / 10) * Math.PI * 2 + (i % 2 ? 0.08 : -0.08))
    parts.push(b)
  }
  return mergeGeometries(parts)
}

function mergeGeometries(geos: THREE.BufferGeometry[]) {
  const pos: number[] = []
  const nor: number[] = []
  for (const g0 of geos) {
    const g = g0.index ? g0.toNonIndexed() : g0
    pos.push(...(g.getAttribute('position').array as Float32Array))
    nor.push(...(g.getAttribute('normal').array as Float32Array))
  }
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  return out
}
