/**
 * Mutable scene state shared between the GSAP master timeline (which writes
 * it, scrubbed by scroll) and the R3F frame loop (which reads and damps it).
 * Nothing here triggers React renders.
 */
export const story = {
  /** 0..1 progress of the whole pinned story */
  progress: 0,
  /** camera crane, in "screens": 0 = grinder, 1 = pour, 2 = sip */
  crane: 0,
  /** slow dolly in (0 = wide, 1 = close) */
  dolly: 0,
  /** orbit around the current station, radians */
  orbit: 0,
  /** GRIND */
  hopperFeed: 1, // beans falling into the hopper from above
  grindFlow: 0, // beans leaving the spout
  knob: 0,
  grinderTilt: 0,
  /** POUR */
  kettleIn: 0,
  kettleTilt: 0,
  stream: 0,
  fill: 0,
  bloom: 0,
  pourSteam: 0,
  /** SIP */
  mugIn: 0,
  mugSpin: 0,
  sipSteam: 0,
  /** pointer, -1..1, damped */
  px: 0,
  py: 0,
}

export type StoryState = typeof story

export const isTouch = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: none), (pointer: coarse)').matches

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
