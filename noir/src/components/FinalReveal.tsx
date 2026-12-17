import gsap from 'gsap'
import { useScene } from '../lib/useScene'
import { Split } from './Split'
import { Logo } from './Logo'
import { CtaButton } from './Magnetic'
import { scrollToEl } from '../lib/scroll'

/**
 * SCENE 06 — THE REVEAL
 * The studio wakes up around the car. Two statements, then the marque.
 */
export function FinalReveal() {
  const ref = useScene(5, (tl, root) => {
    const q = gsap.utils.selector(root)
    tl.fromTo(q('[data-l1] [data-unit]'), { yPercent: 120, rotate: 8 }, { yPercent: 0, rotate: 0, duration: 0.1, stagger: 0.006, ease: 'power3.out' }, 0.08)
      .to(q('[data-l1] [data-unit]'), { yPercent: -120, opacity: 0, filter: 'blur(10px)', duration: 0.08, stagger: 0.004, ease: 'power2.in' }, 0.32)
      .fromTo(q('[data-l2]'), { scale: 1.6, opacity: 0, filter: 'blur(20px)', letterSpacing: '0.3em' }, { scale: 1, opacity: 1, filter: 'blur(0px)', letterSpacing: '0em', duration: 0.14, ease: 'power3.out' }, 0.42)
      .to(q('[data-l2]'), { yPercent: -60, scale: 0.6, opacity: 0, duration: 0.1, ease: 'power2.in' }, 0.64)
      .fromTo(q('[data-logo] [data-letters] path, [data-logo] [data-slash]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.12, stagger: 0.02 }, 0.7)
      .fromTo(q('[data-logo]'), { scale: 0.85, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.1 }, 0.7)
      .fromTo(q('[data-cta]'), { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.08, stagger: 0.02 }, 0.82)
      .fromTo(q('[data-floorline]'), { scaleX: 0 }, { scaleX: 1, duration: 0.3 }, 0.02)
  })

  return (
    <section ref={ref} id="reveal" className="scene z-[6]" style={{ height: '440svh' }} aria-label="The Reveal">
      <div className="stage">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[40vh] bg-[linear-gradient(to_top,#050505,transparent)]" />
        <div data-floorline className="pointer-events-none absolute left-0 right-0 top-[72%] h-px bg-[linear-gradient(90deg,transparent,rgba(224,16,42,0.9),transparent)]" />

        <h2 className="sr-only">Not built to follow. Built to lead.</h2>
        <div aria-hidden className="absolute inset-x-0 top-[16vh] text-center font-display uppercase leading-[0.86]">
          <div data-l1 className="text-[14vw] md:text-[9.5vw]">
            <Split text="NOT BUILT" unitClassName="chrome" />
            <br />
            <Split text="TO FOLLOW." unitClassName="chrome" />
          </div>
        </div>
        <div aria-hidden className="absolute inset-x-0 top-[18vh] text-center font-display uppercase leading-[0.86]">
          <div data-l2 className="text-[16vw] opacity-0 [filter:drop-shadow(0_10px_30px_rgba(0,0,0,0.7))] md:text-[12vw]">
            <span className="chrome">BUILT TO</span>
            <br />
            <span className="chrome-red">LEAD.</span>
          </div>
        </div>

        <div className="absolute inset-x-0 top-[12vh] flex flex-col items-center gap-6 md:top-[10vh]">
          <div data-logo className="text-silver opacity-0">
            <Logo className="w-[min(62vw,460px)]" strokeWidth={1.8} />
          </div>
          <p data-cta className="mono-label text-[10px] text-steel">Spectre · Concept Nº 01 · Edition of 99</p>
        </div>
        <div className="absolute inset-x-0 bottom-[9vh] flex flex-col items-center gap-5 px-5 md:flex-row md:justify-center">
          <div data-cta>
            <CtaButton label="Discover the machine" onClick={() => scrollToEl('#machine', 2)} />
          </div>
          <div data-cta>
            <CtaButton label="Request a viewing" variant="ghost" onClick={() => scrollToEl('#contact')} />
          </div>
        </div>
      </div>
    </section>
  )
}
