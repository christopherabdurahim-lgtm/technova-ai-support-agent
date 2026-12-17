/**
 * The film's shot list. `s` is the story position (scene index + scene
 * progress) and every value between two keys is eased, so the camera, the
 * car and the lighting stay continuous whichever way the user scrolls.
 *
 * Scenes 2 (design) and 4 (interior) are opaque DOM scenes: while they cover
 * the canvas the rig "cuts" to the next set-up, unseen.
 */
export interface Shot {
  s: number
  cam: [number, number, number]
  tgt: [number, number, number]
  fov: number
  rot: number // car yaw
  carX: number
  env: number // environment (reflection) intensity
  key: number // white key light
  red: number // red sweep light
  sweep: number // red sweep position -1 → 1
  rim: number // red back light
  glow: number // LED signature
  streak: number // speed streaks
  spin: number // base wheel speed
  ring: number // studio halo
  floor: number // floor sheen
}

const base: Omit<Shot, 's'> = {
  cam: [6, 1, 4], tgt: [0, 0.5, 0], fov: 30, rot: 0, carX: 0, env: 0.6, key: 0.5, red: 1, sweep: 0,
  rim: 1, glow: 1, streak: 0, spin: 0, ring: 0, floor: 0.3,
}
const k = (s: number, o: Partial<Shot>): Shot => ({ ...base, ...o, s })

export const SHOTS: Shot[] = [
  // 01 — ARRIVAL: darkness, a red blade of light finds the silhouette
  k(0, { cam: [8.4, 0.45, 5.6], tgt: [0.2, 1.15, 0], fov: 28, env: 0.0, key: 0, red: 0.9, sweep: -1, rim: 0.4, glow: 0.05, floor: 0 }),
  k(0.45, { cam: [6.6, 0.6, 4.6], tgt: [0.2, 0.9, 0], fov: 28, env: 0.18, key: 0, red: 1.3, sweep: 0.1, rim: 0.9, glow: 0.7, floor: 0.15 }),
  k(1.0, { cam: [4.7, 0.8, 3.3], tgt: [0.4, 0.5, 0], fov: 30, env: 0.55, key: 0.35, red: 1.1, sweep: 1, rim: 1, glow: 1, floor: 0.3 }),
  // 02 — THE MACHINE: orbit, rotate, highlight
  k(1.22, { cam: [4.4, 1.05, 3.9], tgt: [0.2, 0.55, 0], fov: 30, rot: -0.15, env: 0.8, key: 0.6, sweep: 0.6 }),
  k(1.45, { cam: [0.6, 0.95, 6.5], tgt: [0.1, 0.55, 0], fov: 30, rot: -0.3, env: 0.9, key: 0.7, sweep: -0.2 }),
  k(1.68, { cam: [-3.6, 2.3, 4.9], tgt: [-0.7, 0.7, 0], fov: 30, rot: -0.55, env: 0.9, key: 0.6, sweep: -0.9 }),
  k(1.88, { cam: [0.4, 7.4, 3.4], tgt: [0, 0.3, 0], fov: 32, rot: -1.25, env: 1, key: 0.8, sweep: 0 }),
  k(2.02, { cam: [0.2, 9.4, 1.4], tgt: [0, 0.2, 0], fov: 32, rot: -1.6, env: 1, key: 0.8, sweep: 0 }),
  // hidden cut behind the DESIGN scene
  k(2.84, { cam: [0.6, 0.7, 8.4], tgt: [0.4, 1.25, 0], fov: 30, rot: 0, carX: -6, env: 0.7, key: 0.2, red: 1.6, sweep: 0, rim: 1.4, streak: 1, spin: 4, floor: 0.6 }),
  // 04 — PERFORMANCE: the car at speed, side-on
  k(3.2, { cam: [0.6, 0.7, 8.0], tgt: [0.4, 1.25, 0], fov: 30, rot: 0, carX: 0.6, env: 0.7, key: 0.2, red: 1.6, sweep: 0.5, rim: 1.4, streak: 1, spin: 4, floor: 0.6 }),
  k(3.6, { cam: [-0.4, 0.45, 6.8], tgt: [0.2, 1.0, 0], fov: 32, rot: 0.06, carX: 0.2, env: 0.7, key: 0.2, red: 1.8, sweep: -0.5, rim: 1.4, streak: 1.4, spin: 6, floor: 0.6 }),
  k(4.02, { cam: [2.9, 0.55, 3.4], tgt: [1.6, 0.7, 0], fov: 34, rot: 0.1, carX: 0, env: 0.7, key: 0.2, red: 1.6, sweep: 0.8, rim: 1.4, streak: 1.6, spin: 8, floor: 0.6 }),
  // hidden cut behind the INTERIOR scene
  k(4.86, { cam: [10.5, 0.45, 0.05], tgt: [0, 0.55, 0], fov: 26, rot: 0, env: 0.05, key: 0, red: 0.4, sweep: 0, rim: 0.4, glow: 1, ring: 0, floor: 0.1 }),
  // 06 — THE REVEAL: the studio lights come up
  k(5.25, { cam: [8.2, 0.55, 0.4], tgt: [0, 0.6, 0], fov: 26, env: 0.15, key: 0, red: 0.6, sweep: 0, rim: 1, ring: 0.35, floor: 0.3 }),
  k(5.6, { cam: [6.2, 1.0, 3.0], tgt: [0, 0.55, 0], fov: 28, rot: 0.1, env: 0.8, key: 0.8, red: 1, sweep: 0.6, rim: 1.2, ring: 1, floor: 0.8 }),
  k(6.0, { cam: [5.4, 1.5, 5.0], tgt: [-0.2, 0.6, 0], fov: 30, rot: 0.25, env: 1.1, key: 1, red: 1, sweep: 1, rim: 1.2, ring: 1, floor: 1 }),
]

/** Story windows (s) in which each hotspot label is shown. */
export const HOTSPOT_WINDOWS: Record<string, [number, number]> = {
  light: [1.14, 1.38],
  brakes: [1.32, 1.55],
  cell: [1.4, 1.62],
  core: [1.56, 1.8],
  aero: [1.6, 1.86],
}
