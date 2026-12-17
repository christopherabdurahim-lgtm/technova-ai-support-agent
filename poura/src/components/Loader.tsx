import { useEffect, useRef } from 'react'
import { gsap, lockScroll } from '../lib/scroll'
import { prefersReducedMotion } from '../lib/story'
import { useUI } from '../store/ui'

/** Counter + roasting bean, then the curtain lifts like a lid off the cup. */
export function Loader() {
  const root = useRef<HTMLDivElement>(null!)
  const num = useRef<HTMLSpanElement>(null!)
  const setReady = useUI((s) => s.setReady)

  useEffect(() => {
    lockScroll(true)
    window.scrollTo(0, 0)
    const q = gsap.utils.selector(root)
    const counter = { v: 0 }
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts?.ready ?? Promise.resolve()
    const minTime = new Promise((r) => setTimeout(r, prefersReducedMotion() ? 200 : 1900))
    const tl = gsap.timeline()
    tl.from(q('.ld-letter'), { yPercent: 110, duration: 1.1, stagger: 0.06, ease: 'expo.out' }, 0.1)
      .from(q('.ld-meta'), { autoAlpha: 0, y: 10, duration: 0.8, stagger: 0.1 }, 0.4)
      .to(counter, {
        v: 86,
        duration: 1.7,
        ease: 'power2.inOut',
        onUpdate: () => (num.current.textContent = String(Math.round(counter.v)).padStart(3, '0')),
      }, 0)
      .to(q('.ld-bean'), { rotate: 200, duration: 1.8, ease: 'power2.inOut' }, 0)
      .to(q('.ld-fill'), { scaleY: 0.86, duration: 1.7, ease: 'power2.inOut' }, 0)

    Promise.all([fonts, minTime]).then(() => {
      gsap
        .timeline({
          onComplete: () => {
            lockScroll(false)
            root.current.style.display = 'none'
          },
        })
        .to(counter, {
          v: 100,
          duration: 0.5,
          ease: 'power2.out',
          onUpdate: () => (num.current.textContent = String(Math.round(counter.v)).padStart(3, '0')),
        })
        .to(q('.ld-fill'), { scaleY: 1, duration: 0.5 }, 0)
        .to(q('.ld-letter'), { yPercent: -110, duration: 0.8, stagger: 0.04, ease: 'expo.in' }, 0.35)
        .to(q('.ld-meta, .ld-bean-wrap'), { autoAlpha: 0, duration: 0.4 }, 0.4)
        .add(() => setReady(true), 0.95)
        .to(root.current, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.25, ease: 'expo.inOut' }, 0.95)
        .to(q('.ld-panel'), { yPercent: -18, duration: 1.25, ease: 'expo.inOut' }, 0.95)
    })
    return () => {
      tl.kill()
    }
  }, [setReady])

  return (
    <div ref={root} className="fixed inset-0 z-[300] overflow-hidden bg-ink text-cream" style={{ clipPath: 'inset(0% 0% 0% 0%)' }} role="status" aria-label="Loading">
      <div className="ld-fill absolute inset-x-0 bottom-0 h-full origin-bottom scale-y-0 bg-[#3a2117]" />
      <div className="ld-panel relative flex h-full flex-col items-center justify-center">
        <div className="ld-bean-wrap mb-10 h-16 w-16">
          <svg className="ld-bean h-full w-full" viewBox="0 0 64 64" aria-hidden>
            <ellipse cx="32" cy="32" rx="17" ry="25" fill="#b8754e" />
            <path d="M24 12c12 10 3 26 16 40" stroke="#2b1810" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          </svg>
        </div>
        <div className="flex overflow-hidden">
          {'POURA'.split('').map((c, i) => (
            <span key={i} className="ld-letter font-headline inline-block text-[22vw] leading-[0.9] md:text-[12vw]">
              {c}
            </span>
          ))}
        </div>
        <p className="ld-meta font-serif-soft mt-4 text-lg italic opacity-80">The art of coffee</p>
        <div className="ld-meta absolute bottom-8 left-6 eyebrow opacity-60 md:left-10">Specialty coffee · Est. 2019</div>
        <div className="ld-meta absolute bottom-6 right-6 font-headline text-5xl md:right-10 md:text-7xl">
          <span ref={num}>000</span>
        </div>
      </div>
    </div>
  )
}
