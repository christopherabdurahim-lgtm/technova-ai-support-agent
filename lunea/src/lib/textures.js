import * as THREE from 'three'

// Seeded random so the boutique looks the same on every visit.
export function rng(seed = 1) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function canvas(w, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}

function finish(c, { repeat, srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = aniso
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(repeat[0], repeat[1])
  }
  t.needsUpdate = true
  return t
}

function veins(ctx, r, x0, y0, w, h, { count, color, width, alpha, blur }) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(x0, y0, w, h)
  ctx.clip()
  ctx.filter = `blur(${blur}px)`
  ctx.strokeStyle = color
  ctx.lineCap = 'round'
  for (let i = 0; i < count; i++) {
    let x = x0 + r() * w
    let y = y0 + r() * h
    let a = r() * Math.PI * 2
    const len = 40 + r() * 160
    ctx.globalAlpha = alpha * (0.35 + r() * 0.65)
    ctx.lineWidth = width * (0.3 + r() * 1.2)
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let s = 0; s < len; s++) {
      a += (r() - 0.5) * 0.35
      x += Math.cos(a) * 3
      y += Math.sin(a) * 3
      ctx.lineTo(x, y)
      if (r() < 0.01) {
        ctx.stroke()
        ctx.lineWidth *= 0.6
        ctx.beginPath()
        ctx.moveTo(x, y)
      }
    }
    ctx.stroke()
  }
  ctx.restore()
}

function mottle(ctx, r, x0, y0, w, h, color, n, size, alpha) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(x0, y0, w, h)
  ctx.clip()
  ctx.filter = `blur(${size / 2}px)`
  ctx.fillStyle = color
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = alpha * r()
    ctx.beginPath()
    ctx.arc(x0 + r() * w, y0 + r() * h, size * (0.4 + r()), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

// Wall / furniture marble that tiles.
export function marbleTexture({ base = '#0b0b0d', vein = '#8c8170', seed = 3, size = 1024, veinAlpha = 0.5 } = {}) {
  const [c, ctx] = canvas(size)
  const r = rng(seed)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, size, size)
  mottle(ctx, r, 0, 0, size, size, '#ffffff', 60, 80, 0.025)
  veins(ctx, r, 0, 0, size, size, { count: 26, color: vein, width: 2.2, alpha: veinAlpha, blur: 1.4 })
  veins(ctx, r, 0, 0, size, size, { count: 50, color: vein, width: 0.8, alpha: veinAlpha * 0.6, blur: 0.6 })
  return finish(c, { repeat: [1, 1] })
}

export function woodTexture({ base = '#2a160b', grain = '#140904', seed = 9, size = 1024 } = {}) {
  const [c, ctx] = canvas(size)
  const r = rng(seed)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, size, size)
  for (let i = 0; i < 420; i++) {
    const x = r() * size
    ctx.globalAlpha = 0.08 + r() * 0.25
    ctx.strokeStyle = r() > 0.75 ? '#5b3419' : grain
    ctx.lineWidth = 0.6 + r() * 2.6
    ctx.beginPath()
    let xx = x
    ctx.moveTo(xx, 0)
    for (let y = 0; y <= size; y += 16) {
      xx += Math.sin(y * 0.01 + i) * 0.8 + (r() - 0.5) * 0.6
      ctx.lineTo(xx, y)
    }
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  return finish(c, { repeat: [1, 1] })
}

// One large texture that paints the whole boutique floor, room by room.
// World extent: x [-40, 40], z [-36, 44].
export const FLOOR_EXTENT = { x0: -40, x1: 40, z0: -36, z1: 44 }
export function floorTexture(size = 4096) {
  const [c, ctx] = canvas(size)
  const r = rng(21)
  const { x0, x1, z0, z1 } = FLOOR_EXTENT
  const sx = size / (x1 - x0)
  const sz = size / (z1 - z0)
  const P = (x, z) => [(x - x0) * sx, (z - z0) * sz]
  const rect = (bx0, bx1, bz0, bz1) => {
    const [a, b] = P(bx0, bz0)
    const [cc, d] = P(bx1, bz1)
    return [a, b, cc - a, d - b]
  }

  // Exterior: dark wet stone pavers
  ctx.fillStyle = '#07080a'
  ctx.fillRect(0, 0, size, size)
  {
    const [x, y, w, h] = rect(-40, 40, 14.4, 44)
    mottle(ctx, r, x, y, w, h, '#1c1e24', 500, 30, 0.25)
    ctx.strokeStyle = '#000'
    ctx.globalAlpha = 0.9
    ctx.lineWidth = 2
    for (let gx = -40; gx <= 40; gx += 1.6) {
      const [px] = P(gx, 0)
      ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y + h); ctx.stroke()
    }
    for (let gz = 14.4; gz <= 44; gz += 0.8) {
      const [, py] = P(0, gz)
      ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(x + w, py); ctx.stroke()
    }
    // ivory runner leading to the doors
    const [rx, ry, rw, rh] = rect(-1.6, 1.6, 14.4, 34)
    ctx.globalAlpha = 1
    ctx.fillStyle = '#2b2720'
    ctx.fillRect(rx, ry, rw, rh)
    ctx.strokeStyle = '#b89558'
    ctx.lineWidth = 5
    ctx.strokeRect(rx + 10, ry - 20, rw - 20, rh + 10)
  }

  const blackMarble = (bx) => {
    const [x, y, w, h] = rect(...bx)
    ctx.globalAlpha = 1
    ctx.fillStyle = '#060607'
    ctx.fillRect(x, y, w, h)
    mottle(ctx, r, x, y, w, h, '#2a2620', Math.floor(w * h / 3000), 40, 0.18)
    veins(ctx, r, x, y, w, h, { count: Math.floor(w * h / 9000), color: '#9e917a', width: 2.4, alpha: 0.5, blur: 1.5 })
    veins(ctx, r, x, y, w, h, { count: Math.floor(w * h / 5000), color: '#6d6455', width: 1, alpha: 0.4, blur: 0.8 })
    return [x, y, w, h]
  }
  const grid = (bx, step, color, width, alpha) => {
    const [bx0, bx1, bz0, bz1] = bx
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.strokeStyle = color
    ctx.lineWidth = width
    for (let gx = bx0; gx <= bx1 + 0.001; gx += step) {
      const [px, py0] = P(gx, bz0); const [, py1] = P(gx, bz1)
      ctx.beginPath(); ctx.moveTo(px, py0); ctx.lineTo(px, py1); ctx.stroke()
    }
    for (let gz = bz0; gz <= bz1 + 0.001; gz += step) {
      const [px0, py] = P(bx0, gz); const [px1] = P(bx1, gz)
      ctx.beginPath(); ctx.moveTo(px0, py); ctx.lineTo(px1, py); ctx.stroke()
    }
    ctx.restore()
  }

  // Grand gallery: black marble, gold inlay grid, compass medallion under the moon
  blackMarble([-14, 14, -14, 14.4])
  grid([-14, 14, -14, 14], 2, '#000', 2, 0.9)
  grid([-12, 12, -12, 12], 8, '#b8914f', 4, 0.8)
  {
    const [cx, cy] = P(0, -3.2)
    ctx.save()
    ctx.strokeStyle = '#c8a25e'
    ctx.globalAlpha = 0.9
    for (const [rad, lw] of [[3.6, 6], [3.3, 2], [2.2, 3]]) {
      ctx.lineWidth = lw
      ctx.beginPath(); ctx.arc(cx, cy, rad * sx, 0, Math.PI * 2); ctx.stroke()
    }
    ctx.lineWidth = 2
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2
      const r0 = (i % 4 === 0 ? 1.2 : 2.2) * sx
      ctx.beginPath()
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0)
      ctx.lineTo(cx + Math.cos(a) * 3.3 * sx, cy + Math.sin(a) * 3.3 * sx)
      ctx.stroke()
    }
    ctx.restore()
    // a long gold line from the door to the medallion
    const [, a] = P(0, 14)
    const [, b] = P(0, 0.4)
    ctx.fillStyle = '#c8a25e'
    ctx.globalAlpha = 0.8
    ctx.fillRect(cx - 3, b, 6, a - b)
  }

  // Women: warm ivory marble, large tiles, thin gold joints
  {
    const [x, y, w, h] = rect(14, 32, -9, 9)
    ctx.globalAlpha = 1
    ctx.fillStyle = '#cbbda6'
    ctx.fillRect(x, y, w, h)
    mottle(ctx, r, x, y, w, h, '#efe4d0', 400, 30, 0.4)
    veins(ctx, r, x, y, w, h, { count: 90, color: '#8f7d63', width: 1.6, alpha: 0.35, blur: 1.2 })
    grid([14, 32, -9, 9], 1.5, '#b08a4d', 2, 0.55)
  }

  // Men: black marble, wider slabs, steel joints
  blackMarble([-32, -14, -9, 9])
  grid([-32, -14, -9, 9], 3, '#8d99a8', 2, 0.5)

  // Niche: dark herringbone oak
  {
    const [x, y, w, h] = rect(-15, -1, -30, -14)
    ctx.save()
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip()
    ctx.fillStyle = '#1a0e07'
    ctx.fillRect(x, y, w, h)
    const L = 0.9 * sx
    const W = 0.18 * sx
    for (let gz = -31; gz < -13; gz += 0.36) {
      for (let gx = -16; gx < 0; gx += 0.36) {
        const [px, py] = P(gx, gz)
        const odd = Math.round((gx + gz) / 0.36) % 2 === 0
        ctx.save()
        ctx.translate(px, py)
        ctx.rotate(odd ? Math.PI / 4 : -Math.PI / 4)
        const tone = 18 + Math.floor(r() * 22)
        ctx.fillStyle = `rgb(${tone + 22},${tone + 8},${tone - 6})`
        ctx.fillRect(-L / 2, -W / 2, L, W)
        ctx.strokeStyle = '#080402'
        ctx.lineWidth = 1.2
        ctx.strokeRect(-L / 2, -W / 2, L, W)
        ctx.restore()
      }
    }
    ctx.restore()
  }

  // Exclusive: midnight stone with a gold star inlay
  {
    const [x, y, w, h] = rect(1, 15, -30, -14)
    ctx.globalAlpha = 1
    ctx.fillStyle = '#05070f'
    ctx.fillRect(x, y, w, h)
    mottle(ctx, r, x, y, w, h, '#18213a', 400, 30, 0.35)
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = '#d9c08a'
      ctx.globalAlpha = 0.2 + r() * 0.6
      ctx.fillRect(x + r() * w, y + r() * h, 1.5, 1.5)
    }
    const [cx, cy] = P(8, -24)
    ctx.strokeStyle = '#c8a25e'
    ctx.globalAlpha = 0.85
    ctx.lineWidth = 4
    ctx.beginPath(); ctx.arc(cx, cy, 4.2 * sx, 0, Math.PI * 2); ctx.stroke()
    ctx.lineWidth = 2
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8
      ctx.beginPath(); ctx.moveTo(cx, cy)
      ctx.lineTo(cx + Math.cos(a) * 4.2 * sx, cy + Math.sin(a) * 4.2 * sx)
      ctx.stroke()
    }
  }

  // Thresholds: gold strips in every doorway
  ctx.globalAlpha = 1
  ctx.fillStyle = '#c8a25e'
  for (const b of [[-2.2, 2.2, 13.8, 14.4], [13.7, 14.3, -2, 2], [-14.3, -13.7, -2, 2], [-9.7, -6.3, -14.3, -13.7], [6.3, 9.7, -14.3, -13.7]]) {
    const [x, y, w, h] = rect(...b)
    ctx.fillRect(x, y, w, h)
  }

  const t = finish(c, { aniso: 16 })
  return t
}

// Moon surface for the gallery sculpture.
export function moonTexture() {
  const [c, ctx] = canvas(1024, 512)
  const r = rng(77)
  ctx.fillStyle = '#e9e1cf'
  ctx.fillRect(0, 0, 1024, 512)
  mottle(ctx, r, 0, 0, 1024, 512, '#a99f8b', 140, 50, 0.35)
  for (let i = 0; i < 160; i++) {
    const x = r() * 1024, y = 40 + r() * 432, rad = 3 + Math.pow(r(), 3) * 40
    const g = ctx.createRadialGradient(x, y, rad * 0.2, x, y, rad)
    g.addColorStop(0, 'rgba(120,110,95,0.45)')
    g.addColorStop(0.8, 'rgba(150,140,120,0.15)')
    g.addColorStop(1, 'rgba(255,250,240,0.25)')
    ctx.globalAlpha = 1
    ctx.fillStyle = g
    ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill()
  }
  return finish(c)
}

export function glowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const [c, ctx] = canvas(256)
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  g.addColorStop(0, inner)
  g.addColorStop(1, outer)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  return finish(c, { srgb: false })
}

export const SERIF = '"Cormorant Garamond", "Didot", "Bodoni 72", Georgia, serif'
export const SANS = '"Jost", "Futura", "Helvetica Neue", Arial, sans-serif'

function spaced(ctx, text, x, y, spacing) {
  // letter-spaced text centred at x
  const chars = [...text]
  const widths = chars.map((ch) => ctx.measureText(ch).width)
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1)
  let cx = x - total / 2
  chars.forEach((ch, i) => {
    ctx.fillText(ch, cx + widths[i] / 2, y)
    cx += widths[i] + spacing
  })
}

// Bottle label: transparent background, engraved look.
export function labelTexture(product, dark) {
  const [c, ctx] = canvas(512, 512)
  const ink = dark ? 'rgba(240,226,196,0.95)' : 'rgba(26,20,14,0.92)'
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `500 46px ${SANS}`
  spaced(ctx, 'LUNÉA', 256, 150, 22)
  ctx.fillRect(206, 196, 100, 2)
  const name = product.name.toUpperCase()
  let fs = 64
  ctx.font = `500 ${fs}px ${SERIF}`
  while (ctx.measureText(name).width > 430 && fs > 30) {
    fs -= 2
    ctx.font = `500 ${fs}px ${SERIF}`
  }
  ctx.fillText(name, 256, 270)
  ctx.font = `400 26px ${SANS}`
  spaced(ctx, product.concentration.toUpperCase(), 256, 345, 6)
  ctx.font = `italic 400 30px ${SERIF}`
  ctx.fillText('Paris', 256, 400)
  const t = finish(c)
  return t
}

// Large signage (facade, room plaques). Renders gold glyphs on transparent ground.
export function signTexture(lines, { w = 2048, h = 512, color = '#e8cf98' } = {}) {
  const [c, ctx] = canvas(w, h)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.shadowColor = color
  ctx.shadowBlur = 18
  lines.forEach(({ text, size, y, font = SERIF, weight = 400, spacing = 0 }) => {
    ctx.font = `${weight} ${size}px ${font}`
    spaced(ctx, text, w / 2, y, spacing)
  })
  return finish(c)
}
