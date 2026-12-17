import { useEffect, useRef, useState } from 'react'
import { gsap } from '../lib/scroll'
import { useUI } from '../store/ui'

const STEPS = [
  { t: '0:00', title: 'Rinse & preheat', body: 'Rinse the paper filter with hot water, warm the server, discard.' },
  { t: '0:00', title: 'Dose', body: '18 g of coffee, ground medium-fine, like coarse sand.' },
  { t: '0:30', title: 'Bloom', body: 'Pour 40 g of water at 94°C and wait thirty seconds while the bed rises.' },
  { t: '1:45', title: 'Spiral', body: 'Pour slowly in spirals to 300 g, keeping the level steady.' },
  { t: '3:00', title: 'Drawdown', body: 'Let it drain, swirl the server, then pour into a warm cup.' },
]

/** Floating round button (bottom-right in the reference) → pour-over brew guide. */
export function BrewGuide() {
  const open = useUI((s) => s.guide)
  const setOpen = useUI((s) => s.setGuide)
  const ready = useUI((s) => s.ready)
  const panel = useRef<HTMLDivElement>(null!)
  const btn = useRef<HTMLButtonElement>(null!)
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (ready) gsap.fromTo(btn.current, { scale: 0 }, { scale: 1, duration: 1, ease: 'elastic.out(1,0.5)', delay: 1.2 })
  }, [ready])

  useEffect(() => {
    if (open) {
      gsap.set(panel.current, { visibility: 'visible' })
      gsap.fromTo(panel.current, { autoAlpha: 0, y: 30, scale: 0.92, transformOrigin: '100% 100%' }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.7, ease: 'expo.out' })
      const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
      window.addEventListener('keydown', onKey)
      return () => window.removeEventListener('keydown', onKey)
    }
    gsap.to(panel.current, { autoAlpha: 0, y: 20, scale: 0.95, duration: 0.4, ease: 'power2.in' })
  }, [open, setOpen])

  return (
    <>
      <div
        ref={panel}
        data-lenis-prevent
        className="fixed bottom-24 right-5 z-[150] w-[min(22rem,calc(100vw-2.5rem))] rounded-3xl bg-paper p-6 text-ink shadow-[0_40px_80px_-30px_rgba(40,12,4,0.6)] md:right-8"
        style={{ visibility: 'hidden' }}
        role="dialog"
        aria-label="Pour-over brew guide"
      >
        <p className="eyebrow text-rust">Brew guide · V60</p>
        <h4 className="font-headline mt-2 text-3xl uppercase">Pour like a barista</h4>
        <ol className="mt-5 space-y-1">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <button
                onClick={() => setStep(i)}
                className={`w-full rounded-2xl px-4 py-3 text-left transition ${step === i ? 'bg-ink text-cream' : 'hover:bg-ink/5'}`}
                aria-expanded={step === i}
              >
                <span className="flex items-center justify-between">
                  <span className="font-semibold">
                    <span className="mr-2 opacity-50">0{i + 1}</span>
                    {s.title}
                  </span>
                  <span className="text-xs opacity-60">{s.t}</span>
                </span>
                {step === i && <span className="mt-1 block text-sm opacity-80">{s.body}</span>}
              </button>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs opacity-60">Ratio 1:16 · 94°C · 3 minutes</p>
      </div>
      <button
        ref={btn}
        onClick={() => setOpen(!open)}
        data-cursor="hover"
        aria-label={open ? 'Close brew guide' : 'Open brew guide'}
        className="fixed bottom-6 right-5 z-[150] grid h-14 w-14 scale-0 place-items-center rounded-full bg-ink text-cream shadow-[0_14px_30px_-10px_rgba(40,12,4,0.6)] transition-colors hover:bg-rust md:right-8"
      >
        {open ? (
          <svg width="14" height="14" viewBox="0 0 12 12" aria-hidden><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.6" /></svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
            <path d="M3 10a7 7 0 1 1 3.2 5.9L3 17l1.1-3.1A7 7 0 0 1 3 10z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
        )}
      </button>
    </>
  )
}
