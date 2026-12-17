/**
 * Shared, mutable, non-React state. Scroll and animation values change every
 * frame, so they live here and are read inside rAF/useFrame loops instead of
 * flowing through React state (which would re-render the tree 60x a second).
 */
export const story = {
  /** Continuous story position: scene index + progress (0 → 6). */
  s: 0,
  /** Smoothed scroll velocity in px/frame, signed. */
  velocity: 0,
  /** Overall page progress 0 → 1. */
  progress: 0,
  /** True while an opaque scene fully covers the WebGL canvas. */
  canvasCovered: false,
  /** Pointer in normalised device coords (-1 → 1). */
  pointer: { x: 0, y: 0 },
  /** Active hotspot id in the machine scene, or null. */
  hotspot: null as string | null,
}

export const SCENES = ['arrival', 'machine', 'design', 'performance', 'interior', 'reveal'] as const
export type SceneId = (typeof SCENES)[number]

export const device = (() => {
  if (typeof window === 'undefined') return { mobile: false, touch: false, reducedMotion: false }
  const touch = window.matchMedia('(hover: none), (pointer: coarse)').matches
  const mobile = touch || window.innerWidth < 820
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  return { mobile, touch, reducedMotion }
})()
