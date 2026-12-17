import * as THREE from 'three'

const cache = new Map<string, THREE.Texture>()
const memo = <T extends THREE.Texture>(key: string, make: () => T): T => {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key) as T
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}

/** deterministic PRNG so textures are identical on every load */
export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Soft contact-shadow blob */
export const shadowTexture = () =>
  memo('shadow', () => {
    const [c, g] = canvas(256, 256)
    const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    grd.addColorStop(0, 'rgba(20,8,4,0.75)')
    grd.addColorStop(0.35, 'rgba(20,8,4,0.42)')
    grd.addColorStop(0.7, 'rgba(20,8,4,0.1)')
    grd.addColorStop(1, 'rgba(20,8,4,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, 256, 256)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  })

/**
 * Stoneware mug: dark speckled clay below, a pale reactive glaze that drips
 * down from the rim. Lathe UVs: u = around, v = along profile (0 base → 1 inside).
 * `glazeTop` is the v at which the rim sits; everything above is inside.
 */
export function stonewareTextures(opts: { clay: string; glaze: string; glaze2: string; line: number; seed: number }) {
  const key = `stone-${opts.clay}-${opts.glaze}-${opts.line}-${opts.seed}`
  const map = memo(key, () => {
    const W = 1024
    const H = 512
    const [c, g] = canvas(W, H)
    const r = rng(opts.seed)
    g.fillStyle = opts.clay
    g.fillRect(0, 0, W, H)
    // clay speckle + throwing rings
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,230,200,0.08)' : 'rgba(0,0,0,0.18)'
      const s = r() * 2.2
      g.fillRect(r() * W, r() * H, s, s)
    }
    for (let y = 0; y < H * opts.line; y += 6 + r() * 10) {
      g.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.06})`
      g.fillRect(0, H - y, W, 1.5)
    }
    // glaze with drips; canvas y=0 is v=1 (flipY)
    const boundary = (u: number) => {
      let b = opts.line
      b -= 0.05 * Math.sin(u * Math.PI * 2 * 3 + 1.3) * 0.5
      b -= 0.03 * Math.sin(u * Math.PI * 2 * 7 + 0.4)
      return b
    }
    const grad = g.createLinearGradient(0, 0, 0, H * (1 - opts.line + 0.1))
    grad.addColorStop(0, opts.glaze)
    grad.addColorStop(1, opts.glaze2)
    g.fillStyle = grad
    g.filter = 'blur(3px)'
    g.beginPath()
    g.moveTo(0, 0)
    for (let x = 0; x <= W; x += 4) g.lineTo(x, (1 - boundary(x / W)) * H)
    g.lineTo(W, 0)
    g.closePath()
    g.fill()
    // drips
    for (let i = 0; i < 26; i++) {
      const x = r() * W
      const len = (0.04 + r() * r() * 0.22) * H
      const w = 10 + r() * 26
      const y0 = (1 - boundary(x / W)) * H - 4
      const dg = g.createLinearGradient(0, y0, 0, y0 + len)
      dg.addColorStop(0, opts.glaze2)
      dg.addColorStop(1, opts.glaze2 + '00')
      g.fillStyle = dg
      g.beginPath()
      g.moveTo(x - w / 2, y0)
      g.bezierCurveTo(x - w / 2, y0 + len * 0.7, x - w * 0.2, y0 + len, x, y0 + len)
      g.bezierCurveTo(x + w * 0.2, y0 + len, x + w / 2, y0 + len * 0.7, x + w / 2, y0)
      g.fill()
    }
    g.filter = 'none'
    // glaze variation: pooled darker flecks + pale crawl
    for (let i = 0; i < 2400; i++) {
      const x = r() * W
      const y = r() * H * (1 - opts.line)
      g.fillStyle = r() > 0.6 ? 'rgba(90,70,55,0.16)' : 'rgba(255,250,240,0.14)'
      const s = 0.5 + r() * r() * 2.2
      g.beginPath()
      g.arc(x, y, s, 0, Math.PI * 2)
      g.fill()
    }
    // inner glaze is a touch darker
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = THREE.RepeatWrapping
    t.anisotropy = 4
    return t
  })
  const rough = memo(key + '-r', () => {
    const W = 256
    const H = 128
    const [c, g] = canvas(W, H)
    g.fillStyle = '#d0d0d0' // clay: rough
    g.fillRect(0, 0, W, H)
    g.fillStyle = '#3c3c3c' // glaze: glossy
    g.fillRect(0, 0, W, H * (1 - opts.line) + 2)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = THREE.RepeatWrapping
    return t
  })
  return { map, rough }
}

/** Top surface of coffee with crema ring */
export function coffeeSurfaceTexture(kind: 'black' | 'crema' | 'latteArt' = 'black') {
  return memo('coffee-' + kind, () => {
    const S = 512
    const [c, g] = canvas(S, S)
    const r = rng(7)
    if (kind === 'latteArt') {
      g.fillStyle = '#7a4524'
      g.fillRect(0, 0, S, S)
      const base = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2)
      base.addColorStop(0, '#a5673a')
      base.addColorStop(0.75, '#8b5130')
      base.addColorStop(1, '#5e3119')
      g.fillStyle = base
      g.fillRect(0, 0, S, S)
      // rosetta
      g.save()
      g.translate(S / 2, S / 2 + 20)
      g.fillStyle = '#f5ead8'
      for (let i = 0; i < 9; i++) {
        const y = 120 - i * 26
        const w = 150 - i * 13
        g.beginPath()
        g.ellipse(0, y, w * 0.95, 30 - i * 1.4, 0, Math.PI, 0)
        g.ellipse(0, y + 6, w * 0.75, 18, 0, 0, Math.PI, true)
        g.fill()
      }
      g.beginPath()
      g.ellipse(0, -132, 44, 46, 0, 0, Math.PI * 2)
      g.fill()
      g.fillRect(-3, -150, 6, 290)
      g.restore()
      // soft edges
      const fade = g.createRadialGradient(S / 2, S / 2, S * 0.3, S / 2, S / 2, S / 2)
      fade.addColorStop(0, 'rgba(0,0,0,0)')
      fade.addColorStop(1, 'rgba(60,28,12,0.55)')
      g.fillStyle = fade
      g.fillRect(0, 0, S, S)
    } else {
      const grd = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2)
      if (kind === 'crema') {
        grd.addColorStop(0, '#c58a52')
        grd.addColorStop(0.6, '#a8683a')
        grd.addColorStop(0.92, '#7a4321')
        grd.addColorStop(1, '#4a2614')
      } else {
        grd.addColorStop(0, '#2a140b')
        grd.addColorStop(0.8, '#331a0e')
        grd.addColorStop(0.94, '#6e3d1f')
        grd.addColorStop(1, '#a8673a')
      }
      g.fillStyle = grd
      g.fillRect(0, 0, S, S)
      // tiger striping / micro-bubbles
      for (let i = 0; i < 900; i++) {
        const a = r() * Math.PI * 2
        const d = Math.sqrt(r()) * S * 0.48
        g.fillStyle = kind === 'crema' ? `rgba(240,200,150,${r() * 0.2})` : `rgba(180,120,70,${r() * 0.25})`
        g.beginPath()
        g.arc(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, r() * 3, 0, Math.PI * 2)
        g.fill()
      }
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  })
}

/** Printed label for the coffee pouch */
export function bagLabelTexture() {
  return memo('bag', () => {
    const W = 512
    const H = 768
    const [c, g] = canvas(W, H)
    g.fillStyle = '#2b1810'
    g.fillRect(0, 0, W, H)
    // kraft texture
    const r = rng(11)
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = `rgba(255,220,180,${r() * 0.05})`
      g.fillRect(r() * W, r() * H, r() * 3, r() * 3)
    }
    g.fillStyle = '#efe7da'
    g.fillRect(40, 150, W - 80, 430)
    g.fillStyle = '#2b1810'
    g.textAlign = 'center'
    g.font = '700 28px "Bricolage Grotesque Variable", sans-serif'
    g.fillText('P O U R A', W / 2, 215)
    g.font = '900 120px "Fraunces Variable", serif'
    g.fillText('Dark', W / 2, 350)
    g.font = 'italic 400 54px "Fraunces Variable", serif'
    g.fillText('roast', W / 2, 410)
    g.fillStyle = '#8c4d35'
    g.fillRect(150, 450, W - 300, 3)
    g.fillStyle = '#2b1810'
    g.font = '600 20px "Bricolage Grotesque Variable", sans-serif'
    g.fillText('SUMATRA · GUATEMALA', W / 2, 500)
    g.fillText('WHOLE BEAN · 340 G', W / 2, 535)
    g.fillStyle = '#efe7da'
    g.font = '600 18px "Bricolage Grotesque Variable", sans-serif'
    g.fillText('SPECIALTY COFFEE', W / 2, 660)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  })
}

/** Brushed-metal roughness streaks */
export function brushedTexture() {
  return memo('brushed', () => {
    const [c, g] = canvas(512, 64)
    const r = rng(3)
    g.fillStyle = '#5a5a5a'
    g.fillRect(0, 0, 512, 64)
    for (let i = 0; i < 700; i++) {
      const v = Math.floor(70 + r() * 80)
      g.fillStyle = `rgba(${v},${v},${v},0.5)`
      g.fillRect(r() * 512, 0, 1, 64)
    }
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    return t
  })
}
