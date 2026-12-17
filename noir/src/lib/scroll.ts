import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { story, device } from './state'
import { clamp } from './math'

gsap.registerPlugin(ScrollTrigger)

export let lenis: Lenis | null = null

interface SceneReg {
  el: HTMLElement
  /** Range of scene progress during which an opaque stage covers the canvas. */
  cover?: [number, number]
  top: number
  height: number
}
const scenes: SceneReg[] = []

/**
 * Every scene after the first overlaps the previous one by one viewport
 * (margin-top: -100vh) and its sticky stage stays put while it plays, so a
 * scene owns its own entrance (masks, irises, wipes) instead of being pushed
 * in by plain scrolling. Scene progress p runs while the stage is stuck:
 * ScrollTrigger's `start: 'top top', end: 'bottom bottom'`. Scene i ends at
 * exactly the scroll position where scene i+1 begins, so s = i + p is
 * continuous across the whole film.
 */
export function registerScene(index: number, el: HTMLElement, cover?: [number, number]) {
  scenes[index] = { el, cover, top: 0, height: 1 }
  measure()
  return () => {
    if (scenes[index]?.el === el) delete scenes[index]
  }
}

function measure() {
  for (const sc of scenes) {
    if (!sc) continue
    const r = sc.el.getBoundingClientRect()
    sc.top = r.top + window.scrollY
    sc.height = sc.el.offsetHeight
  }
}

export function sceneProgress(i: number, y = window.scrollY) {
  const sc = scenes[i]
  if (!sc) return 0
  return clamp((y - sc.top) / Math.max(1, sc.height - window.innerHeight))
}

function computeStory() {
  const y = lenis ? lenis.scroll : window.scrollY
  const vh = window.innerHeight
  let s = 0
  let covered = false
  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i]
    if (!sc) continue
    if (y >= sc.top - 1) s = i + sceneProgress(i, y)
    if (sc.cover) {
      const p = sceneProgress(i, y)
      if (p > sc.cover[0] && p < sc.cover[1]) covered = true
    }
  }
  story.s = s
  story.canvasCovered = covered
  const max = document.documentElement.scrollHeight - vh
  story.progress = clamp(y / Math.max(1, max))
  const vel = lenis ? lenis.velocity : 0
  story.velocity += (vel - story.velocity) * 0.2
}

export function initScroll() {
  if (!device.reducedMotion) {
    lenis = new Lenis({ lerp: device.touch ? 0.12 : 0.085, smoothWheel: true, wheelMultiplier: 0.9, touchMultiplier: 1.4 })
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add((t) => lenis!.raf(t * 1000))
    gsap.ticker.lagSmoothing(0)
  }
  ScrollTrigger.addEventListener('refresh', measure)
  window.addEventListener('resize', measure)
  gsap.ticker.add(computeStory)
  return () => {
    gsap.ticker.remove(computeStory)
    ScrollTrigger.removeEventListener('refresh', measure)
    window.removeEventListener('resize', measure)
    lenis?.destroy()
    lenis = null
  }
}

export function scrollToEl(target: string | HTMLElement | number, offset = 0) {
  if (lenis) lenis.scrollTo(target as never, { offset, duration: 2.2, easing: (t: number) => 1 - Math.pow(1 - t, 4) })
  else {
    const y = typeof target === 'number' ? target : (typeof target === 'string' ? document.querySelector(target) : target)?.getBoundingClientRect().top! + window.scrollY
    window.scrollTo({ top: y + offset, behavior: device.reducedMotion ? 'auto' : 'smooth' })
  }
}

export { gsap, ScrollTrigger }
