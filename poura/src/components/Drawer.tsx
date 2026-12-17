import { useEffect, useRef } from 'react'
import { gsap, lockScroll } from '../lib/scroll'

/** Slide-over panel with a dimmed backdrop, focus handling and Esc to close. */
export function Drawer({
  open,
  onClose,
  children,
  label,
  side = 'right',
  width = 'md:w-[30rem]',
}: {
  open: boolean
  onClose: () => void
  children: React.ReactNode
  label: string
  side?: 'right' | 'left'
  width?: string
}) {
  const root = useRef<HTMLDivElement>(null!)
  const panel = useRef<HTMLDivElement>(null!)
  const shade = useRef<HTMLDivElement>(null!)
  const wasOpen = useRef(false)

  useEffect(() => {
    const from = side === 'right' ? 100 : -100
    if (open) {
      wasOpen.current = true
      lockScroll(true)
      gsap.set(root.current, { visibility: 'visible' })
      gsap.fromTo(shade.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 })
      gsap.fromTo(panel.current, { xPercent: from }, { xPercent: 0, duration: 0.9, ease: 'expo.out' })
      gsap.fromTo(panel.current.querySelectorAll('.dr-in'), { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.05, duration: 0.8, ease: 'expo.out', delay: 0.15 })
      setTimeout(() => panel.current.querySelector<HTMLElement>('button, [href], input')?.focus(), 60)
      const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
      window.addEventListener('keydown', onKey)
      return () => window.removeEventListener('keydown', onKey)
    } else if (wasOpen.current) {
      wasOpen.current = false
      lockScroll(false)
      gsap.to(shade.current, { autoAlpha: 0, duration: 0.5 })
      gsap.to(panel.current, { xPercent: from, duration: 0.6, ease: 'expo.in', onComplete: () => gsap.set(root.current, { visibility: 'hidden' }) })
    }
  }, [open, onClose, side])

  return (
    <div ref={root} className="fixed inset-0 z-[200]" style={{ visibility: 'hidden' }} role="dialog" aria-modal="true" aria-label={label}>
      <div ref={shade} onClick={onClose} className="absolute inset-0 bg-ink/45 backdrop-blur-[3px]" />
      <div
        ref={panel}
        data-lenis-prevent
        className={`absolute top-0 flex h-full w-full flex-col overflow-y-auto bg-paper text-ink ${width} ${side === 'right' ? 'right-0' : 'left-0'}`}
      >
        {children}
      </div>
    </div>
  )
}

export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} data-cursor="hover" aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full border border-ink/15 transition hover:rotate-90 hover:bg-ink hover:text-cream">
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.5" /></svg>
    </button>
  )
}
