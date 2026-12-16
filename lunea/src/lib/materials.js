import * as THREE from 'three'
import { marbleTexture, woodTexture, moonTexture, glowTexture } from './textures'

let M = null

// Shared materials, created once after the loader has generated textures.
export function buildMaterials() {
  if (M) return M
  const blackMarbleTex = marbleTexture({ base: '#08080a', vein: '#a39377', seed: 5 })
  const whiteMarbleTex = marbleTexture({ base: '#e4d9c6', vein: '#9b8a70', seed: 8, veinAlpha: 0.35 })
  const woodTex = woodTexture()
  const moonTex = moonTexture()

  const std = (o) => new THREE.MeshStandardMaterial(o)
  M = {
    textures: { blackMarbleTex, whiteMarbleTex, woodTex, moonTex, glow: glowTexture() },
    gold: std({ color: '#c9a35d', metalness: 1, roughness: 0.22 }),
    goldSoft: std({ color: '#a88444', metalness: 1, roughness: 0.42 }),
    bronze: std({ color: '#6e4a2a', metalness: 0.9, roughness: 0.38 }),
    steel: std({ color: '#b7bec8', metalness: 1, roughness: 0.3 }),
    darkSteel: std({ color: '#3b3f46', metalness: 0.9, roughness: 0.35 }),
    blackMarble: std({ map: blackMarbleTex, color: '#ffffff', metalness: 0.1, roughness: 0.18 }),
    whiteMarble: std({ map: whiteMarbleTex, color: '#ffffff', metalness: 0.05, roughness: 0.25 }),
    ivory: std({ color: '#d9cdb7', metalness: 0, roughness: 0.75 }),
    ivoryWall: std({ color: '#b9ab93', metalness: 0, roughness: 0.9 }),
    wood: std({ map: woodTex, color: '#ffffff', metalness: 0.05, roughness: 0.55 }),
    darkWood: std({ map: woodTex, color: '#7a6a5e', metalness: 0.05, roughness: 0.6 }),
    velvet: std({ color: '#0b1128', metalness: 0, roughness: 1 }),
    matteBlack: std({ color: '#060608', metalness: 0.2, roughness: 0.6 }),
    leather: std({ color: '#120d0b', metalness: 0.1, roughness: 0.55 }),
    ceiling: std({ color: '#07070a', metalness: 0.3, roughness: 0.7 }),
    moon: std({ map: moonTex, emissiveMap: moonTex, emissive: '#fff1d6', emissiveIntensity: 1.25, roughness: 1 }),
    cabinetGlass: new THREE.MeshPhysicalMaterial({
      color: '#ffffff', metalness: 0, roughness: 0.04, transparent: true, opacity: 0.12,
      envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1,
    }),
    mirror: std({ color: '#8a8a8a', metalness: 1, roughness: 0.04 }),
    archGlow: std({ color: '#2a2118', emissive: '#f6dcb4', emissiveIntensity: 0.55, roughness: 1 }),
    // Emissive strips. Base intensities are kept in userData so focus mode can dim them.
    warmStrip: std({ color: '#000', emissive: '#ffcf8a', emissiveIntensity: 3, toneMapped: false }),
    goldStrip: std({ color: '#000', emissive: '#e7c58f', emissiveIntensity: 1.25, toneMapped: false }),
    coolStrip: std({ color: '#000', emissive: '#bcd5ff', emissiveIntensity: 2.6, toneMapped: false }),
    ivoryGlow: std({ color: '#000', emissive: '#fff0d8', emissiveIntensity: 1.6, toneMapped: false }),
    amberGlow: std({ color: '#000', emissive: '#ff9f4a', emissiveIntensity: 2.2, toneMapped: false }),
    whiteGlow: std({ color: '#000', emissive: '#ffffff', emissiveIntensity: 2.4, toneMapped: false }),
  }
  for (const k of ['warmStrip', 'goldStrip', 'coolStrip', 'ivoryGlow', 'amberGlow', 'whiteGlow', 'moon', 'archGlow']) {
    M[k].userData.base = M[k].emissiveIntensity
  }
  M.dimmable = ['warmStrip', 'goldStrip', 'coolStrip', 'ivoryGlow', 'amberGlow', 'whiteGlow', 'moon', 'archGlow'].map((k) => M[k])
  return M
}

export function mats() {
  return M || buildMaterials()
}

// Box geometry whose UVs are scaled by its size, so tiled textures keep a constant world scale.
const boxCache = new Map()
export function worldBox(w, h, d, scale = 0.5) {
  const key = [w, h, d, scale].map((v) => v.toFixed(3)).join(':')
  if (boxCache.has(key)) return boxCache.get(key)
  const g = new THREE.BoxGeometry(w, h, d)
  const uv = g.attributes.uv
  // face order: +x, -x, +y, -y, +z, -z ; 4 vertices each
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
  for (let f = 0; f < 6; f++) {
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v
      uv.setXY(i, uv.getX(i) * dims[f][0] * scale, uv.getY(i) * dims[f][1] * scale)
    }
  }
  boxCache.set(key, g)
  return g
}
