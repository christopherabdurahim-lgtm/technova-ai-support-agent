import { useLayoutEffect, useRef } from 'react'
import { gsap, registerScene } from './scroll'

/**
 * Registers a scene with the story clock and builds its scroll-scrubbed
 * timeline. The timeline is normalised to a duration of 1, so tween
 * positions read directly as scene progress (0 → 1).
 * Everything created inside `build` is reverted on unmount.
 */
export function useScene(
  index: number,
  build: (tl: gsap.core.Timeline, root: HTMLElement) => void,
  cover?: [number, number],
) {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const root = ref.current!
    const unregister = registerScene(index, root, cover)
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: true },
      })
      build(tl, root)
      tl.set({}, {}, 1)
      // A staggered fromTo only renders its first target's start state up
      // front; apply the "from" state to every target so later units do
      // not show before their turn.
      for (const child of tl.getChildren(true, true, false) as gsap.core.Tween[]) {
        const from = child.vars.startAt as gsap.TweenVars | undefined
        if (!child.vars.stagger || !from) continue
        const vars: gsap.TweenVars = { ...from }
        delete vars.immediateRender
        gsap.set(child.targets(), vars)
      }
    }, root)
    return () => {
      ctx.revert()
      unregister()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return ref
}
