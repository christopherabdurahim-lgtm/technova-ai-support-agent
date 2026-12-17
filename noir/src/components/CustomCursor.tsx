import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { device, story } from '../lib/state'

/**
 * Two-part cursor: a precise dot and a lagging ring that swells over
 * interactive elements and shows a label for elements with data-cursor-label.
 */
export function CustomCursor() {
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      story.pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      story.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    if (device.touch) return () => window.removeEventListener('pointermove', onMove)

    document.documentElement.classList.add('has-cursor')
    const dx = gsap.quickTo(dot.current, 'x', { duration: 0.08, ease: 'power3' })
    const dy = gsap.quickTo(dot.current, 'y', { duration: 0.08, ease: 'power3' })
    const rx = gsap.quickTo(ring.current, 'x', { duration: 0.5, ease: 'power3' })
    const ry = gsap.quickTo(ring.current, 'y', { duration: 0.5, ease: 'power3' })
    let shown = false
    const move = (e: PointerEvent) => {
      if (!shown) {
        shown = true
        gsap.to([dot.current, ring.current], { autoAlpha: 1, duration: 0.4 })
      }
      dx(e.clientX)
      dy(e.clientY)
      rx(e.clientX)
      ry(e.clientY)
    }
    const over = (e: PointerEvent) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('a, button, [data-cursor]')
      const text = t?.dataset.cursorLabel ?? ''
      label.current!.textContent = text
      gsap.to(ring.current, {
        scale: t ? (text ? 2.6 : 1.9) : 1,
        backgroundColor: t ? (text ? 'rgba(224,16,42,0.92)' : 'rgba(224,16,42,0.12)') : 'rgba(224,16,42,0)',
        borderColor: t ? 'rgba(224,16,42,0.9)' : 'rgba(201,203,209,0.45)',
        duration: 0.45,
        ease: 'expo.out',
      })
      gsap.to(dot.current, { scale: t ? 0 : 1, duration: 0.3 })
    }
    const down = () => gsap.to(ring.current, { scale: '-=0.25', duration: 0.15, yoyo: true, repeat: 1 })
    const leave = () => {
      shown = false
      gsap.to([dot.current, ring.current], { autoAlpha: 0, duration: 0.3 })
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerover', over, { passive: true })
    window.addEventListener('pointerdown', down)
    document.addEventListener('pointerleave', leave)
    return () => {
      document.documentElement.classList.remove('has-cursor')
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerover', over)
      window.removeEventListener('pointerdown', down)
      document.removeEventListener('pointerleave', leave)
    }
  }, [])

  if (device.touch) return null
  return (
    <>
      <div ref={ring} className="pointer-events-none invisible fixed left-0 top-0 z-[100] -ml-5 -mt-5 grid h-10 w-10 place-items-center rounded-full border border-silver/45 opacity-0" aria-hidden>
        <span ref={label} className="font-mono text-[4px] tracking-[0.2em] text-white uppercase" />
      </div>
      <div ref={dot} className="pointer-events-none invisible fixed left-0 top-0 z-[101] -ml-[3px] -mt-[3px] h-1.5 w-1.5 rounded-full bg-crimson opacity-0" aria-hidden />
    </>
  )
}
