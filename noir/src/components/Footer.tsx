import { useRef, useLayoutEffect, useState } from 'react'
import gsap from 'gsap'
import { Logo } from './Logo'
import { CtaButton } from './Magnetic'
import { scrollToEl } from '../lib/scroll'

export function Footer() {
  const ref = useRef<HTMLElement>(null)
  const [sent, setSent] = useState(false)
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo('[data-giant]', { yPercent: 40 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom bottom', scrub: true } })
    }, ref)
    return () => ctx.revert()
  }, [])
  return (
    <footer ref={ref} id="contact" className="relative z-[7] overflow-hidden border-t border-silver/10 bg-noir px-5 pb-6 pt-24 md:px-10 md:pt-32">
      <div className="grid gap-16 md:grid-cols-[1.3fr_1fr]">
        <div>
          <p className="mono-label text-crimson">Private allocation</p>
          <h2 className="mt-4 font-display text-[13vw] uppercase leading-[0.86] md:text-[6vw]">
            <span className="chrome">99 cars.</span>
            <br />
            <span className="font-serif text-[0.8em] normal-case italic text-silver/80">by invitation only.</span>
          </h2>
        </div>
        <form
          className="flex flex-col justify-end gap-8"
          onSubmit={(e) => {
            e.preventDefault()
            setSent(true)
          }}
        >
          <label className="group block">
            <span className="mono-label text-[10px] text-steel">Your email</span>
            <input
              type="email"
              required
              placeholder="name@domain.com"
              className="mt-2 w-full border-b border-silver/25 bg-transparent py-3 font-display text-2xl uppercase text-silver placeholder:text-steel/40 focus:border-crimson focus:outline-none md:text-3xl"
            />
          </label>
          <div>
            {sent ? (
              <p className="mono-label text-crimson">Request received. We will be in touch.</p>
            ) : (
              <CtaButton label="Request a viewing" />
            )}
          </div>
        </form>
      </div>
      <div className="mt-24 flex flex-wrap items-end justify-between gap-6 border-t border-silver/10 pt-6">
        <ul className="mono-label flex flex-wrap gap-6 text-[10px] text-steel">
          {['Arrival', 'Machine', 'Design', 'Performance', 'Interior', 'Reveal'].map((s) => (
            <li key={s}>
              <button data-cursor="hover" onClick={() => scrollToEl(`#${s === 'Arrival' ? 'arrival' : s.toLowerCase()}`, 2)} className="transition-colors hover:text-white">
                {s}
              </button>
            </li>
          ))}
        </ul>
        <p className="mono-label max-w-sm text-[9px] text-steel/60 md:text-right">
          NOIR is a fictional marque created as a design study. All vehicles, figures and imagery are concept work rendered in real time.
        </p>
      </div>
      <div data-giant className="pointer-events-none mt-10 text-silver/[0.07]" aria-hidden>
        <Logo className="w-full" strokeWidth={1.2} />
      </div>
    </footer>
  )
}
