import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { story, SCENES } from '../lib/state'
import { scrollToEl } from '../lib/scroll'

const LABELS = ['Arrival', 'Machine', 'Design', 'Performance', 'Interior', 'Reveal']

/** Vertical scene rail on the right edge (desktop) / thin bar at the top (mobile). */
export function ScrollProgress() {
  const fill = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const ticks = useRef<HTMLButtonElement[]>([])
  const counter = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let last = -1
    const tick = () => {
      const p = story.progress
      if (fill.current) fill.current.style.transform = `scaleY(${p})`
      if (bar.current) bar.current.style.transform = `scaleX(${p})`
      const idx = Math.min(5, Math.floor(story.s + 0.001))
      if (idx !== last) {
        last = idx
        ticks.current.forEach((t, i) => t?.classList.toggle('is-active', i === idx))
        if (counter.current) counter.current.textContent = String(idx + 1).padStart(2, '0')
      }
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [])

  return (
    <>
      <div ref={bar} className="fixed inset-x-0 top-0 z-[70] h-[2px] origin-left scale-x-0 bg-crimson md:hidden" aria-hidden />
      <nav aria-label="Scenes" className="fixed right-6 top-1/2 z-[70] hidden -translate-y-1/2 items-center gap-5 md:flex">
        <div className="flex flex-col items-end gap-4">
          {SCENES.map((id, i) => (
            <button
              key={id}
              ref={(el) => {
                if (el) ticks.current[i] = el
              }}
              onClick={() => scrollToEl(`#${id}`, 2)}
              data-cursor="hover"
              className="group flex items-center gap-3 [&.is-active_.tick]:w-8 [&.is-active_.tick]:bg-crimson [&.is-active_.lbl]:opacity-100 [&.is-active_.lbl]:translate-x-0"
              aria-label={`Go to ${LABELS[i]}`}
            >
              <span className="lbl mono-label translate-x-2 text-[9px] text-silver opacity-0 transition-all duration-500 group-hover:translate-x-0 group-hover:opacity-70">
                {LABELS[i]}
              </span>
              <span className="tick block h-px w-4 bg-silver/40 transition-all duration-500 group-hover:w-6 group-hover:bg-silver" />
            </button>
          ))}
        </div>
        <div className="relative h-40 w-px bg-silver/15">
          <div ref={fill} className="absolute inset-0 origin-top scale-y-0 bg-crimson" />
        </div>
        <span className="sr-only" ref={counter} />
      </nav>
    </>
  )
}
