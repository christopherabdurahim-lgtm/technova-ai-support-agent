import { useLayoutEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, scrollToY } from '../lib/scroll'
import { setNavTheme } from '../lib/theme'

export function Footer() {
  const root = useRef<HTMLElement>(null!)
  const [joined, setJoined] = useState(false)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(root)
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top 55%',
        onEnter: () => setNavTheme('light'),
        onLeaveBack: () => setNavTheme('dark'),
      })
      // marquee, nudged by scroll velocity
      const loop = gsap.to(q('.mq-track'), { xPercent: -50, duration: 28, ease: 'none', repeat: -1 })
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: (s) => {
          const v = gsap.utils.clamp(-4, 4, s.getVelocity() / 300)
          gsap.to(loop, { timeScale: 1 + Math.abs(v), duration: 0.3, overwrite: true })
          gsap.to(loop, { timeScale: 1, duration: 1.2, delay: 0.3 })
        },
      })
      // giant logo rises out of a mask
      gsap.fromTo(q('.ft-logo span'), { yPercent: 100 }, {
        yPercent: 0,
        stagger: 0.05,
        ease: 'expo.out',
        duration: 1.4,
        scrollTrigger: { trigger: q('.ft-logo')[0], start: 'top 95%' },
      })
      gsap.from(q('.ft-col'), { y: 40, autoAlpha: 0, stagger: 0.1, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: q('.ft-grid')[0], start: 'top 85%' } })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <footer ref={root} id="visit" className="relative overflow-hidden bg-ink pt-24 text-cream md:pt-32">
      <div className="overflow-hidden border-y border-cream/10 py-6" aria-hidden>
        <div className="mq-track flex w-max">
          {Array.from({ length: 2 }, (_, k) => (
            <div key={k} className="font-giant flex shrink-0 items-center gap-10 pr-10 text-[14vw] leading-none text-cream/90 md:text-[8vw]">
              <span>Grind</span>
              <Bean />
              <span className="italic text-clay">Pour</span>
              <Bean />
              <span>Sip</span>
              <Bean />
              <span className="italic text-clay">Repeat</span>
              <Bean />
            </div>
          ))}
        </div>
      </div>

      <div className="ft-grid grid gap-12 px-[6vw] py-20 md:grid-cols-4">
        <div className="ft-col md:col-span-2">
          <p className="eyebrow opacity-60">Visit the bar</p>
          <p className="font-serif-soft mt-4 text-3xl leading-snug md:text-4xl">
            Rua das Flores 28,
            <br />
            Lisbon, Portugal
          </p>
          <p className="mt-4 opacity-70">Mon–Fri 7:30–18:00 · Sat–Sun 9:00–17:00</p>
        </div>
        <div className="ft-col">
          <p className="eyebrow opacity-60">Explore</p>
          <ul className="mt-4 space-y-2">
            {[
              ['Grind', 0],
              ['Shop', -1],
              ['Brew guide', -2],
            ].map(([l]) => (
              <li key={l}>
                <a
                  href={l === 'Shop' ? '#collection' : '#'}
                  onClick={(e) => {
                    if (l === 'Grind') {
                      e.preventDefault()
                      scrollToY(0, 3)
                    }
                  }}
                  data-cursor="hover"
                  className="group inline-flex items-center gap-2 opacity-80 hover:opacity-100"
                >
                  {l}
                  <span className="inline-block transition-transform duration-500 group-hover:translate-x-1">→</span>
                </a>
              </li>
            ))}
            <li>
              <a href="https://www.instagram.com/" target="_blank" rel="noreferrer" data-cursor="hover" className="opacity-80 hover:opacity-100">Instagram ↗</a>
            </li>
          </ul>
        </div>
        <div className="ft-col">
          <p className="eyebrow opacity-60">The weekly roast</p>
          {joined ? (
            <p className="font-serif-soft mt-4 text-xl italic">You’re on the list. See you Tuesday.</p>
          ) : (
            <form
              className="mt-4"
              onSubmit={(e) => {
                e.preventDefault()
                setJoined(true)
              }}
            >
              <label htmlFor="nl" className="sr-only">Email address</label>
              <div className="flex border-b border-cream/30 focus-within:border-cream">
                <input id="nl" type="email" required placeholder="you@email.com" className="w-full bg-transparent py-3 outline-none placeholder:text-cream/35" />
                <button data-cursor="hover" className="eyebrow shrink-0 pl-3">Join →</button>
              </div>
              <p className="mt-3 text-xs opacity-50">New lots, once a week. No spam.</p>
            </form>
          )}
        </div>
      </div>

      <div className="ft-logo flex select-none justify-center overflow-hidden px-[2vw] leading-[0.78]" aria-hidden>
        {'POURA'.split('').map((c, i) => (
          <span key={i} className="font-headline inline-block text-[31vw] text-cream">
            {c}
          </span>
        ))}
      </div>
      <div className="flex flex-col justify-between gap-2 px-[6vw] py-6 text-xs opacity-50 md:flex-row">
        <span>© {new Date().getFullYear()} POURA Specialty Coffee</span>
        <span>The art of coffee. Ground, poured and served with intention.</span>
      </div>
    </footer>
  )
}

function Bean() {
  return (
    <svg viewBox="0 0 64 64" className="h-[0.55em] w-[0.55em] shrink-0" aria-hidden>
      <ellipse cx="32" cy="32" rx="17" ry="25" fill="#b97a55" transform="rotate(25 32 32)" />
      <path d="M26 12c11 10 2 26 14 40" stroke="#2b1810" strokeWidth="3.5" fill="none" strokeLinecap="round" transform="rotate(25 32 32)" />
    </svg>
  )
}
