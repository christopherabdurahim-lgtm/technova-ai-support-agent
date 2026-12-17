import { useEffect, useRef } from 'react'
import { gsap } from '../lib/scroll'
import { isTouch, story } from '../lib/story'

/** Dot + lagging ring. Elements opt in with data-cursor="hover" | "view" | "drag". */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null!)
  const ring = useRef<HTMLDivElement>(null!)
  const label = useRef<HTMLSpanElement>(null!)

  useEffect(() => {
    const touch = isTouch()
    const onMove = (e: PointerEvent) => {
      story.px = (e.clientX / window.innerWidth) * 2 - 1
      story.py = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', onMove)
    if (touch) return () => window.removeEventListener('pointermove', onMove)

    document.documentElement.classList.add('has-cursor')
    gsap.set([dot.current, ring.current], { xPercent: -50, yPercent: -50 })
    const dx = gsap.quickTo(dot.current, 'x', { duration: 0.12, ease: 'power3.out' })
    const dy = gsap.quickTo(dot.current, 'y', { duration: 0.12, ease: 'power3.out' })
    const rx = gsap.quickTo(ring.current, 'x', { duration: 0.55, ease: 'power3.out' })
    const ry = gsap.quickTo(ring.current, 'y', { duration: 0.55, ease: 'power3.out' })
    let mode = ''
    const setMode = (m: string) => {
      if (m === mode) return
      mode = m
      const big = m === 'view' || m === 'drag'
      gsap.to(ring.current, {
        width: big ? 96 : m === 'hover' ? 56 : 34,
        height: big ? 96 : m === 'hover' ? 56 : 34,
        backgroundColor: big ? 'rgba(43,24,16,0.92)' : 'rgba(43,24,16,0)',
        borderColor: big ? 'rgba(43,24,16,0)' : 'rgba(120,80,60,0.7)',
        duration: 0.5,
        ease: 'expo.out',
      })
      gsap.to(dot.current, { scale: m ? 0 : 1, duration: 0.3 })
      label.current.textContent = m === 'view' ? 'View' : m === 'drag' ? 'Drag' : ''
      gsap.to(label.current, { autoAlpha: big ? 1 : 0, duration: 0.3 })
    }
    const move = (e: PointerEvent) => {
      dx(e.clientX)
      dy(e.clientY)
      rx(e.clientX)
      ry(e.clientY)
      const t = (e.target as HTMLElement)?.closest?.('[data-cursor]') as HTMLElement | null
      setMode(t?.dataset.cursor ?? '')
    }
    const down = () => gsap.to(ring.current, { scale: 0.8, duration: 0.2 })
    const up = () => gsap.to(ring.current, { scale: 1, duration: 0.4, ease: 'elastic.out(1,0.5)' })
    const leave = () => gsap.to([dot.current, ring.current], { autoAlpha: 0, duration: 0.3 })
    const enter = () => gsap.to([dot.current, ring.current], { autoAlpha: 1, duration: 0.3 })
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    document.addEventListener('pointerleave', leave)
    document.addEventListener('pointerenter', enter)
    return () => {
      document.documentElement.classList.remove('has-cursor')
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      document.removeEventListener('pointerleave', leave)
      document.removeEventListener('pointerenter', enter)
    }
  }, [])

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[400] hidden [@media(hover:hover)_and_(pointer:fine)]:block">
      <div ref={ring} className="fixed left-0 top-0 grid h-[34px] w-[34px] place-items-center rounded-full border border-[rgba(120,80,60,0.7)]">
        <span ref={label} className="eyebrow invisible text-[0.6rem] text-cream opacity-0" />
      </div>
      <div ref={dot} className="fixed left-0 top-0 h-[7px] w-[7px] rounded-full bg-amber" />
    </div>
  )
}
