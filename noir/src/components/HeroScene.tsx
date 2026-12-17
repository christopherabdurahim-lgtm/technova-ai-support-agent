import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { Split } from './Split'
import { Logo } from './Logo'
import { useScene } from '../lib/useScene'
import { device } from '../lib/state'

/**
 * SCENE 01 — THE ARRIVAL
 * Darkness, a blade of red light, the headline. Scrolling pushes the camera
 * in while the headline breaks apart word by word.
 */
export function HeroScene({ entered }: { entered: boolean }) {
  const intro = useRef<gsap.core.Timeline | null>(null)

  const ref = useScene(0, (tl, root) => {
    const q = gsap.utils.selector(root)
    // headline words separate in different directions and depths
    const words = q('[data-hero-word]')
    const dirs = [
      { x: '-38vw', y: '-14vh', rotate: -8, scale: 1.5 },
      { x: '30vw', y: '-24vh', rotate: 6, scale: 0.7 },
      { x: '-6vw', y: '34vh', rotate: 3, scale: 2.4 },
    ]
    words.forEach((w, i) => {
      tl.to(w, { ...dirs[i % dirs.length], opacity: 0, filter: 'blur(14px)', duration: 0.62, ease: 'power2.in' }, 0.08 + i * 0.05)
    })
    tl.to(q('[data-hero-meta]'), { opacity: 0, y: -30, duration: 0.25, stagger: 0.03 }, 0.02)
      .to(q('[data-scroll-cue]'), { opacity: 0, duration: 0.15 }, 0)
      // red horizon line sweeps across as light moves over the car
      .fromTo(q('[data-sweep]'), { xPercent: -120 }, { xPercent: 120, duration: 0.7, ease: 'power1.inOut' }, 0.05)
      // the background warms: crimson bloom rising behind the car
      .fromTo(q('[data-bloom]'), { opacity: 0.15, scale: 0.6 }, { opacity: 0.9, scale: 1.25, duration: 0.8 }, 0)
      .to(q('[data-bloom]'), { opacity: 0, duration: 0.2 }, 0.8)
      // logo lockup emerges as the words leave
      .fromTo(q('[data-hero-logo]'), { opacity: 0, y: 40, letterSpacing: '1.4em' }, { opacity: 1, y: 0, letterSpacing: '0.6em', duration: 0.35, ease: 'power2.out' }, 0.42)
      .to(q('[data-hero-logo]'), { opacity: 0, y: -40, duration: 0.18 }, 0.84)
      .fromTo(q('[data-letterbox]'), { scaleY: 1 }, { scaleY: 0, duration: 0.5, ease: 'power2.inOut' }, 0.4)
  })

  // entrance once the loader hands over
  useEffect(() => {
    const root = ref.current!
    const q = gsap.utils.selector(root)
    gsap.set(q('[data-hero-word] [data-unit]'), { yPercent: 110 })
    gsap.set(q('[data-hero-meta], [data-scroll-cue]'), { opacity: 0 })
    return () => {
      intro.current?.kill()
    }
  }, [ref])

  useEffect(() => {
    if (!entered) return
    const q = gsap.utils.selector(ref.current!)
    intro.current = gsap
      .timeline({ delay: 0.35 })
      .to(q('[data-hero-word] [data-unit]'), { yPercent: 0, duration: device.reducedMotion ? 0.01 : 1.5, stagger: 0.035, ease: 'expo.out' })
      .fromTo(q('[data-hero-meta]'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1, stagger: 0.08, ease: 'expo.out' }, 0.5)
      .to(q('[data-scroll-cue]'), { opacity: 1, duration: 1 }, 1)
  }, [entered, ref])

  return (
    <section ref={ref} id="arrival" className="scene z-[1]" style={{ height: '250svh' }} aria-label="The Arrival">
      <div className="stage">
        {/* cinematic letterbox bars that open on scroll */}
        <div data-letterbox className="absolute inset-x-0 top-0 z-10 h-[7vh] origin-top bg-noir" />
        <div data-letterbox className="absolute inset-x-0 bottom-0 z-10 h-[7vh] origin-bottom bg-noir" />

        <div data-bloom className="pointer-events-none absolute left-1/2 top-[62%] h-[70vh] w-[110vw] -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(224,16,42,0.45),rgba(125,5,18,0.15)_55%,transparent)] mix-blend-screen" />
        <div data-sweep className="pointer-events-none absolute left-0 top-[71%] h-px w-full bg-[linear-gradient(90deg,transparent,#ff2d43_45%,#fff_50%,#ff2d43_55%,transparent)] opacity-80 shadow-[0_0_30px_6px_rgba(224,16,42,0.5)]" />

        <h1 className="absolute inset-x-0 top-[17vh] z-20 select-none px-4 text-center font-display uppercase leading-[0.86] md:top-[14vh]">
          <span className="block text-[17vw] md:text-[12.5vw]">
            <span data-hero-word className="inline-block"><Split text="BEYOND" unitClassName="chrome" /></span>{' '}
            <span data-hero-word className="inline-block"><Split text="THE" unitClassName="chrome" /></span>
          </span>
          <span className="block text-[17vw] md:text-[12.5vw]">
            <span data-hero-word className="inline-block"><Split text="ORDINARY." unitClassName="chrome-red" /></span>
          </span>
        </h1>

        <div data-hero-logo className="pointer-events-none absolute inset-x-0 top-[22vh] z-20 flex flex-col items-center gap-6 text-silver opacity-0" style={{ letterSpacing: '0.6em' }}>
          <Logo className="w-[min(60vw,420px)]" strokeWidth={2} />
          <span className="mono-label text-[10px] text-silver/70">Spectre — Concept Nº 01</span>
        </div>

        <div data-hero-meta className="absolute bottom-[10vh] left-5 z-20 max-w-[16rem] md:left-10">
          <p className="mono-label mb-3 text-crimson">( Introducing )</p>
          <p className="font-serif text-xl italic leading-snug text-silver md:text-2xl">
            The Spectre. A hypercar that arrives the way a storm does.
          </p>
        </div>
        <div data-hero-meta className="absolute bottom-[10vh] right-5 z-20 hidden text-right md:right-24 md:block">
          <p className="mono-label text-steel">Hybrid V12 · 1,200 hp</p>
          <p className="mono-label mt-1 text-steel">Edition of 99</p>
        </div>
        <div data-scroll-cue className="absolute bottom-[9vh] left-1/2 z-20 hidden md:flex -translate-x-1/2 flex-col items-center gap-3">
          <span className="mono-label text-[9px] text-silver/70">Scroll to ignite</span>
          <span className="relative block h-12 w-px overflow-hidden bg-silver/15">
            <span className="absolute inset-0 bg-crimson motion-safe:animate-[scroll-cue_2.2s_cubic-bezier(0.65,0,0.35,1)_infinite]" />
          </span>
        </div>
      </div>
    </section>
  )
}
