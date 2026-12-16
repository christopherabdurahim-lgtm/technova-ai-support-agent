import { useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { labelTexture } from '../lib/textures'
import { mats } from '../lib/materials'
import { useStore } from '../store'

// Procedural perfume bottles. Every bottle stands with its base at y = 0 and is ~0.25 m tall.

function lathe(points, segments = 64) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments)
}

function prism(rTop, rBottom, h, sides) {
  const g = new THREE.CylinderGeometry(rTop, rBottom, h, sides, 1)
  g.rotateY(Math.PI / sides) // put a flat face to the front
  return g.toNonIndexed()
}

const geoCache = new Map()
function shapeParts(shape) {
  if (geoCache.has(shape)) return geoCache.get(shape)
  let p
  switch (shape) {
    case 'monolith': {
      const glass = new RoundedBoxGeometry(0.16, 0.2, 0.085, 4, 0.016).translate(0, 0.1, 0)
      const liquid = new RoundedBoxGeometry(0.128, 0.14, 0.055, 2, 0.01).translate(0, 0.098, 0)
      const base = new RoundedBoxGeometry(0.158, 0.03, 0.083, 2, 0.012).translate(0, 0.015, 0)
      p = { glass, liquid, base, neckY: 0.2, labelZ: 0.0435, labelY: 0.1, labelS: 0.1, cap: 'cube', top: 0.2 }
      break
    }
    case 'lune': {
      const glass = new THREE.CylinderGeometry(0.11, 0.11, 0.058, 72).rotateX(Math.PI / 2).translate(0, 0.122, 0)
      const liquid = new THREE.CylinderGeometry(0.09, 0.09, 0.036, 64).rotateX(Math.PI / 2).translate(0, 0.122, 0)
      const base = new THREE.BoxGeometry(0.1, 0.014, 0.06).translate(0, 0.007, 0)
      p = { glass, liquid, base, baseMetal: true, neckY: 0.232, labelZ: 0.0296, labelY: 0.122, labelS: 0.1, cap: 'sphere', top: 0.232 }
      break
    }
    case 'obelisk': {
      const glass = prism(0.046, 0.068, 0.22, 6).translate(0, 0.11, 0)
      const liquid = prism(0.034, 0.054, 0.16, 6).translate(0, 0.1, 0)
      const base = prism(0.068, 0.07, 0.022, 6).translate(0, 0.011, 0)
      p = { glass, liquid, base, neckY: 0.22, labelZ: 0.054, labelY: 0.1, labelS: 0.07, cap: 'spire', top: 0.22 }
      break
    }
    case 'amphora': {
      const glass = lathe([[0, 0], [0.05, 0], [0.072, 0.025], [0.084, 0.075], [0.076, 0.135], [0.044, 0.185], [0.022, 0.205], [0.022, 0.222], [0, 0.222]])
      const liquid = lathe([[0, 0.02], [0.05, 0.02], [0.066, 0.04], [0.074, 0.08], [0.068, 0.13], [0, 0.13]], 48)
      p = { glass, liquid, base: null, neckY: 0.222, labelZ: 0, labelR: 0.0845, labelY: 0.085, labelS: 0.075, cap: 'tall', top: 0.222 }
      break
    }
    case 'orb': {
      const glass = new THREE.SphereGeometry(0.098, 64, 48).scale(1, 0.96, 1).translate(0, 0.1, 0)
      const liquid = new THREE.SphereGeometry(0.078, 48, 32).scale(1, 0.8, 1).translate(0, 0.082, 0)
      const base = new THREE.CylinderGeometry(0.05, 0.055, 0.012, 48).translate(0, 0.006, 0)
      p = { glass, liquid, base, baseMetal: true, neckY: 0.192, labelZ: 0, labelR: 0.0992, labelY: 0.1, labelS: 0.07, cap: 'diamond', top: 0.192 }
      break
    }
    case 'facet': {
      const glass = prism(0.074, 0.074, 0.19, 8).translate(0, 0.095, 0)
      const liquid = prism(0.056, 0.056, 0.125, 8).translate(0, 0.09, 0)
      const base = prism(0.0735, 0.0735, 0.03, 8).translate(0, 0.015, 0)
      p = { glass, liquid, base, neckY: 0.19, labelZ: 0.0685, labelY: 0.095, labelS: 0.075, cap: 'octa', top: 0.19 }
      break
    }
    case 'flacon':
    default: {
      const glass = lathe([[0, 0], [0.068, 0], [0.074, 0.01], [0.074, 0.165], [0.062, 0.192], [0.022, 0.206], [0.02, 0.222], [0, 0.222]])
      const liquid = lathe([[0, 0.024], [0.06, 0.024], [0.064, 0.03], [0.064, 0.14], [0, 0.14]], 48)
      p = { glass, liquid, base: null, neckY: 0.222, labelZ: 0, labelR: 0.0752, labelY: 0.09, labelS: 0.08, cap: 'cyl', top: 0.222 }
    }
  }
  geoCache.set(shape, p)
  return p
}

const capGeo = {
  cube: new RoundedBoxGeometry(0.07, 0.07, 0.07, 3, 0.008).translate(0, 0.045, 0),
  sphere: new THREE.SphereGeometry(0.036, 48, 32).translate(0, 0.045, 0),
  spire: prism(0.0, 0.046, 0.11, 6).translate(0, 0.065, 0),
  tall: new THREE.CylinderGeometry(0.026, 0.03, 0.07, 48).translate(0, 0.045, 0),
  diamond: new THREE.OctahedronGeometry(0.045, 0).scale(1, 1.25, 1).translate(0, 0.062, 0),
  octa: prism(0.042, 0.042, 0.07, 8).translate(0, 0.045, 0),
  cyl: new THREE.CylinderGeometry(0.036, 0.036, 0.075, 48).translate(0, 0.048, 0),
}
const collarGeo = new THREE.CylinderGeometry(0.022, 0.024, 0.016, 32).translate(0, 0.008, 0)
const finialGeo = new THREE.SphereGeometry(0.014, 24, 16).translate(0, 0.088, 0)
const labelGeo = new THREE.PlaneGeometry(1, 1)
const curvedCache = new Map()
function curvedLabel(r, size) {
  const k = r + ':' + size
  if (!curvedCache.has(k)) {
    const theta = size / r
    curvedCache.set(k, new THREE.CylinderGeometry(r, r, size, 24, 1, true, -theta / 2, theta))
  }
  return curvedCache.get(k)
}

const glassCache = new Map()
function glassMaterial(tint, quality, key = tint) {
  const k = key + quality
  if (glassCache.has(k)) return glassCache.get(k)
  const m =
    quality === 'high'
      ? new THREE.MeshPhysicalMaterial({
          color: tint, transmission: 1, thickness: 0.35, roughness: 0.04, ior: 1.5, metalness: 0,
          clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.2, specularIntensity: 1,
          attenuationColor: new THREE.Color(tint), attenuationDistance: 0.9,
        })
      : new THREE.MeshPhysicalMaterial({
          color: tint, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.32,
          clearcoat: 1, envMapIntensity: 2.4, depthWrite: false,
        })
  glassCache.set(k, m)
  return m
}

const liquidCache = new Map()
function liquidMaterial(color) {
  if (liquidCache.has(color)) return liquidCache.get(color)
  const c = new THREE.Color(color)
  const m = new THREE.MeshPhysicalMaterial({
    color: c, roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05,
    emissive: c.clone().multiplyScalar(0.35), envMapIntensity: 1.2, sheen: 0.4, sheenColor: c,
  })
  liquidCache.set(color, m)
  return m
}

function capMaterial(cap, quality) {
  const M = mats()
  if (cap === 'gold') return M.gold
  if (cap === 'silver') return M.steel
  if (cap === 'bronze') return M.bronze
  if (cap === 'black') return capBlack
  return glassMaterial('#ffffff', quality, 'crystal-cap')
}
const capBlack = new THREE.MeshStandardMaterial({ color: '#0a0a0c', metalness: 0.6, roughness: 0.12 })

const labelCache = new Map()
function labelMat(product) {
  if (labelCache.has(product.id)) return labelCache.get(product.id)
  const lum = new THREE.Color(product.liquid).getHSL({}).l
  const dark = lum < 0.38
  const m = new THREE.MeshBasicMaterial({ map: labelTexture(product, dark), transparent: true, depthWrite: false, toneMapped: false })
  labelCache.set(product.id, m)
  return m
}

export function Bottle({ product, glassRef }) {
  const quality = useStore((s) => s.quality)
  const parts = shapeParts(product.shape)
  const M = mats()
  const glass = useMemo(() => glassMaterial(product.glass, quality), [product.glass, quality])
  const liquid = useMemo(() => liquidMaterial(product.liquid), [product.liquid])
  const cap = capMaterial(product.cap, quality)
  const label = labelMat(product)
  const collar = product.cap === 'silver' || product.cap === 'black' ? M.steel : M.gold

  return (
    <group>
      <mesh ref={glassRef} geometry={parts.glass} material={glass} renderOrder={2} />
      <mesh geometry={parts.liquid} material={liquid} />
      {parts.base && <mesh geometry={parts.base} material={parts.baseMetal ? collar : glass} />}
      {parts.labelR ? (
        <mesh geometry={curvedLabel(parts.labelR, parts.labelS)} material={label} position={[0, parts.labelY, 0]} renderOrder={3} />
      ) : (
        <mesh geometry={labelGeo} material={label} position={[0, parts.labelY, parts.labelZ]} scale={parts.labelS} renderOrder={3} />
      )}
      <group position={[0, parts.neckY, 0]}>
        <mesh geometry={collarGeo} material={collar} />
        <mesh geometry={capGeo[parts.cap]} material={cap} />
        {parts.cap === 'tall' && <mesh geometry={finialGeo} material={collar} />}
      </group>
    </group>
  )
}

export function bottleHeight(shape) {
  return shapeParts(shape).top + 0.1
}
