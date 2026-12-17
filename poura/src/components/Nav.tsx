import { useEffect, useRef } from 'react'
import { gsap, ScrollTrigger, scrollToTarget } from '../lib/scroll'
import { useCart, cartCount } from '../store/cart'
import { useUI } from '../store/ui'
import { Magnetic } from './Magnetic'

const LINKS = [
  { label: 'Grind', to: 'grind' },
  { label: 'Pour', to: 'pour' },
  { label: 'Sip', to: 'sip' },
  { label: 'Shop', to: '#collection' },
  { label: 'Visit', to: '#visit' },
]

export function Nav() {
  const bar = useRef<HTMLElement>(null!)
  const badge = useRef<HTMLSpanElement>(null!)
  const lines = useCart((s) => s.lines)
  const bump = useCart((s) => s.bump)
  const openCart = useCart((s) => s.setOpen)
  const setSearch = useUI((s) => s.setSearch)
  const menu = useUI((s) => s.menu)
  const setMenu = useUI((s) => s.setMenu)
  const ready = useUI((s) => s.ready)
  const count = cartCount(lines)

  // reveal after loader
  useEffect(() => {
    if (!ready) return
    gsap.fromTo(bar.current.querySelectorAll('.nav-in'), { yPercent: -120, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.2, stagger: 0.06, ease: 'expo.out', delay: 0.35 })
  }, [ready])

  // hide on scroll down, show on scroll up
  useEffect(() => {
    let shown = true
    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        const want = self.direction < 0 || self.scroll() < 80
        if (want !== shown) {
          shown = want
          gsap.to(bar.current, { yPercent: want ? 0 : -110, duration: 0.7, ease: 'expo.out' })
        }
      },
    })
    return () => st.kill()
  }, [])

  // cart badge pop
  useEffect(() => {
    if (!bump) return
    gsap.fromTo(badge.current, { scale: 1.8 }, { scale: 1, duration: 0.8, ease: 'elastic.out(1, 0.35)' })
  }, [bump])

  const go = (to: string) => {
    setMenu(false)
    setTimeout(() => scrollToTarget(to), menu ? 450 : 0)
  }

  return (
    <>
      <header ref={bar} className="nav-c fixed inset-x-0 top-0 z-[120] transition-colors duration-700">
        <div className="flex items-center justify-between px-[5vw] py-5 md:py-6">
          <button onClick={() => go('grind')} data-cursor="hover" className="nav-in text-left leading-none" aria-label="POURA, back to top">
            <span className="font-headline block text-[1.45rem] tracking-[-0.02em]">POURA</span>
            <span className="eyebrow mt-1 block text-[0.52rem] opacity-70">Specialty coffee</span>
          </button>
          <nav className="hidden items-center gap-9 md:flex" aria-label="Primary">
            {LINKS.map((l) => (
              <button key={l.label} onClick={() => go(l.to)} data-cursor="hover" className="nav-in group relative eyebrow text-[0.66rem]">
                {l.label}
                <span className="absolute -bottom-1.5 left-0 h-px w-full origin-right scale-x-0 bg-current transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:origin-left group-hover:scale-x-100" />
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2 md:gap-4">
            <span className="nav-in hidden md:inline-block">
              <Magnetic>
                <button onClick={() => go('#collection')} data-cursor="hover" className="nav-pill pill border px-5 py-2.5">
                  Shop now
                </button>
              </Magnetic>
            </span>
            <button onClick={() => setSearch(true)} data-cursor="hover" aria-label="Search" className="nav-in grid h-10 w-10 place-items-center rounded-full transition hover:bg-current/10">
              <svg width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" /><path d="M12.5 12.5L17 17" stroke="currentColor" strokeWidth="1.5" /></svg>
            </button>
            <button onClick={() => openCart(true)} data-cursor="hover" aria-label={`Cart, ${count} items`} className="nav-in relative grid h-10 w-10 place-items-center rounded-full">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden><path d="M3 6h12l-1 10H4L3 6z" stroke="currentColor" strokeWidth="1.5" /><path d="M6 6V5a3 3 0 016 0v1" stroke="currentColor" strokeWidth="1.5" /></svg>
              <span ref={badge} className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-amber px-1 text-[0.6rem] font-bold text-cream">
                {count}
              </span>
            </button>
            <button onClick={() => setMenu(!menu)} aria-label="Menu" aria-expanded={menu} className="nav-in grid h-10 w-10 place-items-center md:hidden">
              <span className="relative block h-3 w-6">
                <span className={`absolute left-0 top-0 h-[1.5px] w-full bg-current transition-transform duration-500 ${menu ? 'translate-y-[5px] rotate-45' : ''}`} />
                <span className={`absolute bottom-0 left-0 h-[1.5px] w-full bg-current transition-transform duration-500 ${menu ? '-translate-y-[5.5px] -rotate-45' : ''}`} />
              </span>
            </button>
          </div>
        </div>
      </header>
      <MobileMenu go={go} />
    </>
  )
}

function MobileMenu({ go }: { go: (to: string) => void }) {
  const menu = useUI((s) => s.menu)
  const root = useRef<HTMLDivElement>(null!)
  useEffect(() => {
    const q = gsap.utils.selector(root)
    if (menu) {
      document.documentElement.dataset.menu = 'open'
      gsap.timeline()
        .set(root.current, { visibility: 'visible' })
        .fromTo(root.current, { clipPath: 'circle(0% at 92% 4%)' }, { clipPath: 'circle(150% at 92% 4%)', duration: 0.9, ease: 'expo.inOut' })
        .fromTo(q('.mm-link'), { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.06, ease: 'expo.out' }, 0.35)
    } else if (root.current.style.visibility === 'visible') {
      delete document.documentElement.dataset.menu
      gsap.timeline()
        .to(root.current, { clipPath: 'circle(0% at 92% 4%)', duration: 0.6, ease: 'expo.inOut' })
        .set(root.current, { visibility: 'hidden' })
    }
  }, [menu])
  return (
    <div ref={root} className="fixed inset-0 z-[110] flex flex-col justify-end bg-ink px-[6vw] pb-14 text-cream md:hidden" style={{ visibility: 'hidden' }}>
      <ul className="space-y-1">
        {LINKS.map((l, i) => (
          <li key={l.label} className="overflow-hidden">
            <button onClick={() => go(l.to)} className="mm-link font-headline flex items-baseline gap-4 text-[17vw] uppercase">
              <span className="eyebrow text-[0.6rem] opacity-50">0{i + 1}</span>
              {l.label}
            </button>
          </li>
        ))}
      </ul>
      <p className="font-serif-soft mt-10 text-lg italic opacity-70">Every great moment begins with a single bean.</p>
    </div>
  )
}
