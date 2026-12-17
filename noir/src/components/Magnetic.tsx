import { useEffect, useRef, type ReactNode } from 'react'
import gsap from 'gsap'
import { device } from '../lib/state'

/** Pulls its child toward the pointer while hovered; springs back on leave. */
export function Magnetic({ children, strength = 0.35, className = '' }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || device.touch || device.reducedMotion) return
    const inner = el.firstElementChild as HTMLElement
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' })
    const ixTo = gsap.quickTo(inner, 'x', { duration: 0.6, ease: 'power3' })
    const iyTo = gsap.quickTo(inner, 'y', { duration: 0.6, ease: 'power3' })
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width / 2)
      const dy = e.clientY - (r.top + r.height / 2)
      xTo(dx * strength)
      yTo(dy * strength)
      ixTo(dx * strength * 0.35)
      iyTo(dy * strength * 0.35)
    }
    const leave = () => {
      gsap.to([el, inner], { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1, 0.35)' })
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
      gsap.killTweensOf([el, inner])
    }
  }, [strength])
  return (
    <div ref={ref} className={`inline-block ${className}`}>
      {children}
    </div>
  )
}

/** Premium pill CTA: a crimson fill wipes up from below on hover. */
export function CtaButton({ label, onClick, variant = 'solid' }: { label: string; onClick?: () => void; variant?: 'solid' | 'ghost' }) {
  return (
    <Magnetic>
      <button
        onClick={onClick}
        data-cursor="hover"
        className={`group relative inline-flex items-center gap-5 overflow-hidden rounded-full border px-8 py-5 md:px-10 md:py-6 font-wide text-[10px] md:text-[11px] font-bold tracking-[0.32em] uppercase transition-colors duration-500 ${
          variant === 'solid' ? 'border-crimson text-white' : 'border-silver/30 text-silver'
        }`}
      >
        <span className={`absolute inset-0 translate-y-full rounded-full bg-crimson transition-transform duration-700 ease-(--ease-expo) group-hover:translate-y-0 ${variant === 'solid' ? 'translate-y-0 group-hover:translate-y-full' : ''}`} />
        {variant === 'solid' && <span className="absolute inset-0 -translate-y-full rounded-full bg-white transition-transform duration-700 ease-(--ease-expo) group-hover:translate-y-0" />}
        <span className={`relative transition-colors duration-500 ${variant === 'solid' ? 'group-hover:text-noir' : 'group-hover:text-white'}`}>{label}</span>
        <span className={`relative grid h-7 w-7 place-items-center rounded-full border transition-all duration-500 ${variant === 'solid' ? 'border-white/60 group-hover:border-noir group-hover:text-noir' : 'border-silver/40'}`}>
          <svg width="10" height="10" viewBox="0 0 10 10" className="transition-transform duration-500 group-hover:translate-x-0.5" aria-hidden>
            <path d="M1 5h8M5.5 1.5 9 5 5.5 8.5" stroke="currentColor" fill="none" strokeWidth="1.2" />
          </svg>
        </span>
      </button>
    </Magnetic>
  )
}
