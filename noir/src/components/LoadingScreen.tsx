import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { Logo } from './Logo'
import { lenis } from '../lib/scroll'
import { device } from '../lib/state'

const SYSTEMS = ['Monocoque', 'V12 core', 'Axial motors', 'Active aero', 'Light signature']

/**
 * Ignition sequence. The counter tracks real readiness (fonts + the WebGL
 * scene compiling its first frame) with a short minimum so it never flashes.
 */
export function LoadingScreen({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const count = useRef<HTMLSpanElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const lines = useRef<HTMLLIElement[]>([])
  const progress = useRef({ v: 0 })
  const readyRef = useRef(ready)
  readyRef.current = ready
  const done = useRef(false)

  useEffect(() => {
    history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
    lenis?.stop()
    const ctx = gsap.context(() => {
      gsap.set('[data-letters] path, [data-slash]', { strokeDasharray: 1, strokeDashoffset: 1 })
      gsap.to('[data-letters] path', { strokeDashoffset: 0, duration: 1.6, stagger: 0.18, ease: 'power2.inOut', delay: 0.2 })
      gsap.to('[data-slash]', { strokeDashoffset: 0, duration: 0.6, ease: 'expo.out', delay: 1.3 })
    }, root)
    let fontsReady = false
    document.fonts.ready.then(() => (fontsReady = true))
    const start = performance.now()
    const min = device.reducedMotion ? 400 : 2200
    let lastT = performance.now()
    const tick = () => {
      const now = performance.now()
      const dt = Math.min(0.1, (now - lastT) / 1000)
      lastT = now
      const t = Math.min(1, (performance.now() - start) / min)
      const cap = (fontsReady ? 0.5 : 0.3) + (readyRef.current ? 0.5 : 0.18)
      const target = Math.min(t, cap)
      const p = progress.current
      p.v += (target - p.v) * (1 - Math.exp(-dt * 6))
      if (t >= 1 && cap >= 1 && p.v > 0.985) p.v = 1
      const pct = Math.round(p.v * 100)
      if (count.current) count.current.textContent = String(pct).padStart(3, '0')
      if (bar.current) bar.current.style.transform = `scaleX(${p.v})`
      lines.current.forEach((l, i) => l?.classList.toggle('is-on', p.v > (i + 1) / (SYSTEMS.length + 1)))
      if (p.v >= 1 && !done.current) {
        done.current = true
        gsap.ticker.remove(tick)
        exit()
      }
    }
    const exit = () => {
      const q = gsap.utils.selector(root.current)
      const tl = gsap.timeline({
        onComplete: () => {
          lenis?.start()
          root.current?.remove()
        },
      })
      tl.to(root.current!.querySelector('[data-logo]'), { color: '#e0102a', duration: 0.25, ease: 'power2.in' })
        .to(q('[data-lhud]'), { autoAlpha: 0, y: 10, duration: 0.4, stagger: 0.04 }, '<')
        .to(root.current!.querySelector('[data-logo]'), { scale: 0.92, opacity: 0, filter: 'blur(8px)', duration: 0.5, ease: 'power3.in' }, '+=0.15')
        .fromTo(q('[data-flash]'), { scaleX: 0 }, { scaleX: 1, duration: 0.45, ease: 'expo.inOut' }, '-=0.25')
        .add(() => onDone(), '-=0.05')
        .to(q('[data-half=top]'), { yPercent: -100, duration: 1.2, ease: 'expo.inOut' })
        .to(q('[data-half=bottom]'), { yPercent: 100, duration: 1.2, ease: 'expo.inOut' }, '<')
        .to(q('[data-flash]'), { opacity: 0, duration: 0.5 }, '<0.3')
    }
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      ctx.revert()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div ref={root} className="fixed inset-0 z-[200]" role="status" aria-live="polite" aria-label="Loading NOIR">
      <div data-half="top" className="absolute inset-x-0 top-0 h-1/2 bg-noir" />
      <div data-half="bottom" className="absolute inset-x-0 bottom-0 h-1/2 bg-noir" />
      <div data-flash className="absolute left-0 right-0 top-1/2 h-px origin-center scale-x-0 bg-crimson shadow-[0_0_24px_4px_rgba(224,16,42,0.7)]" />

      <div className="absolute inset-0 grid place-items-center">
        <div data-logo className="text-silver">
          <Logo className="w-[min(46vw,280px)]" strokeWidth={2.2} />
        </div>
      </div>

      <div data-lhud className="absolute left-6 top-6 md:left-10 md:top-8 mono-label text-steel">NOIR Automotive — Ignition</div>
      <div data-lhud className="absolute right-6 top-6 md:right-10 md:top-8 mono-label text-steel">Concept Nº 01</div>

      <ul data-lhud className="absolute bottom-8 left-6 space-y-1.5 md:bottom-10 md:left-10">
        {SYSTEMS.map((s, i) => (
          <li
            key={s}
            ref={(el) => {
              if (el) lines.current[i] = el
            }}
            className="mono-label flex w-56 justify-between text-[10px] text-steel/50 transition-colors duration-300 [&.is-on]:text-silver [&.is-on_i]:text-crimson"
          >
            <span>{s}</span>
            <i className="not-italic">{'—'}</i>
          </li>
        ))}
      </ul>

      <div data-lhud className="absolute bottom-6 right-6 text-right md:bottom-8 md:right-10">
        <span ref={count} className="block font-display text-[22vw] leading-[0.8] text-silver/90 tabular-nums md:text-[11vw]">
          000
        </span>
      </div>
      <div data-lhud className="absolute bottom-0 left-0 h-px w-full bg-silver/10">
        <div ref={bar} className="h-full origin-left scale-x-0 bg-crimson" />
      </div>
    </div>
  )
}
