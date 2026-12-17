import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { AnimatePresence, motion } from 'framer-motion'
import { Split } from './Split'
import { useScene } from '../lib/useScene'
import { HOTSPOTS } from '../three/car/Car'
import { hotspotEls } from '../lib/hotspots'
import { story } from '../lib/state'
import { audio } from '../lib/audio'

const VIEWS = [
  { name: 'Front three-quarter', at: 1.0 },
  { name: 'Profile', at: 1.38 },
  { name: 'Rear three-quarter', at: 1.6 },
  { name: 'Plan view', at: 1.82 },
]

/**
 * SCENE 02 — THE MACHINE
 * The camera orbits while the car turns beneath it; anatomy labels track
 * real points on the 3D body and open on click.
 */
export function CarExperience() {
  const [active, setActive] = useState<string | null>(null)
  const viewEls = useRef<HTMLLIElement[]>([])

  const ref = useScene(1, (tl, root) => {
    const q = gsap.utils.selector(root)
    tl.fromTo(q('[data-eng] [data-unit]'), { yPercent: 115 }, { yPercent: 0, duration: 0.1, stagger: 0.004, ease: 'power3.out' }, 0.0)
      .fromTo(q('[data-eng-sub]'), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.06 }, 0.08)
      // headline retires to a corner title as the anatomy tour begins
      .to(q('[data-eng]'), { scale: 0.34, duration: 0.1, ease: 'power2.inOut' }, 0.17)
      .to(q('[data-eng-sub]'), { opacity: 0, duration: 0.04 }, 0.17)
      .fromTo(q('[data-views]'), { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.06 }, 0.2)
      .fromTo(q('[data-backword]'), { xPercent: 10 }, { xPercent: -45, duration: 1 }, 0)
      // red light streaks slicing the frame
      .fromTo(q('[data-streak="0"]'), { xPercent: -110 }, { xPercent: 110, duration: 0.14, ease: 'power2.inOut' }, 0.26)
      .fromTo(q('[data-streak="1"]'), { xPercent: 110 }, { xPercent: -110, duration: 0.14, ease: 'power2.inOut' }, 0.5)
      .fromTo(q('[data-streak="2"]'), { xPercent: -110 }, { xPercent: 110, duration: 0.14, ease: 'power2.inOut' }, 0.7)
      // plan-view blueprint overlay
      .fromTo(q('[data-plan]'), { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.84)
      .fromTo(q('[data-plan] [data-draw]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.1, stagger: 0.01 }, 0.85)
      .to(q('[data-views], [data-eng]'), { opacity: 0, duration: 0.05 }, 0.93)
  })

  // which camera set-up are we in? (ticker, no re-render)
  useEffect(() => {
    let last = -1
    const tick = () => {
      let idx = 0
      VIEWS.forEach((v, i) => {
        if (story.s >= v.at) idx = i
      })
      if (idx === last) return
      last = idx
      viewEls.current.forEach((el, i) => el?.classList.toggle('is-active', i === idx))
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [])

  // close the detail card once its label leaves the frame
  useEffect(() => {
    if (!active) return
    const tick = () => {
      const el = hotspotEls.get(active)
      if (!el || el.style.visibility === 'hidden') setActive(null)
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [active])

  const spot = HOTSPOTS.find((h) => h.id === active)

  return (
    <section ref={ref} id="machine" className="scene z-[2]" style={{ height: '500svh' }} aria-label="The Machine">
      <div className="stage">
        <div data-backword className="outline-text pointer-events-none absolute top-[38%] whitespace-nowrap font-display text-[34vw] leading-none opacity-40 select-none">
          SPECTRE · SPECTRE
        </div>

        {[0, 1, 2].map((i) => (
          <div
            key={i}
            data-streak={i}
            className="pointer-events-none absolute left-0 h-[2px] w-full -skew-y-3 bg-[linear-gradient(90deg,transparent,rgba(255,45,67,0.15)_20%,#ff2d43_70%,#fff)] shadow-[0_0_24px_3px_rgba(224,16,42,0.6)]"
            style={{ top: `${28 + i * 22}%` }}
          />
        ))}

        <div className="absolute inset-x-0 bottom-[10vh] px-5 md:px-10">
          <h2 data-eng className="origin-top-left font-display uppercase leading-[0.85]">
            <span className="block text-[15vw] md:text-[10vw]"><Split text="ENGINEERED" unitClassName="chrome" /></span>
            <span className="block text-[15vw] md:text-[10vw]">
              <Split text="TO" unitClassName="chrome" /> <Split text="DOMINATE." unitClassName="chrome-red" />
            </span>
          </h2>
          <p data-eng-sub className="mt-6 max-w-md text-sm leading-relaxed text-silver/70 md:text-base">
            Every surface is an argument with the air. Select a marker to open the anatomy of the Spectre.
          </p>
        </div>

        <ol data-views className="absolute bottom-[9vh] right-5 space-y-2 text-right md:right-24" aria-label="Camera view">
          {VIEWS.map((v, i) => (
            <li
              key={v.name}
              ref={(el) => {
                if (el) viewEls.current[i] = el
              }}
              className="mono-label flex items-center justify-end gap-3 text-[10px] text-steel/60 transition-colors duration-500 [&.is-active]:text-silver [&.is-active_i]:w-10 [&.is-active_i]:bg-crimson"
            >
              {v.name}
              <i className="block h-px w-4 bg-steel/40 transition-all duration-500" />
            </li>
          ))}
        </ol>

        {/* plan-view blueprint */}
        <svg data-plan className="pointer-events-none absolute inset-0 h-full w-full opacity-0" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid meet" aria-hidden>
          <g stroke="#c9cbd1" strokeOpacity="0.5" strokeWidth="1" fill="none">
            <path data-draw pathLength={1} strokeDasharray="1" d="M260 470 H740" />
            <path data-draw pathLength={1} strokeDasharray="1" d="M260 460 V480 M740 460 V480" />
            <path data-draw pathLength={1} strokeDasharray="1" d="M800 190 V410 M790 190 H810 M790 410 H810" />
            <path data-draw pathLength={1} strokeDasharray="1" stroke="#e0102a" strokeOpacity="1" d="M200 300 H800" strokeDashoffset="1" />
          </g>
          <text x="500" y="500" fill="#c9cbd1" fontFamily="JetBrains Mono" fontSize="12" letterSpacing="3" textAnchor="middle">4,840 MM</text>
          <text x="830" y="304" fill="#c9cbd1" fontFamily="JetBrains Mono" fontSize="12" letterSpacing="3">2,040 MM</text>
          <text x="200" y="290" fill="#e0102a" fontFamily="JetBrains Mono" fontSize="10" letterSpacing="3">CENTRELINE</text>
        </svg>

        {/* hotspot labels: positioned every frame from the 3D rig */}
        {HOTSPOTS.map((h) => (
          <div
            key={h.id}
            ref={(el) => {
              if (el) hotspotEls.set(h.id, el)
              else hotspotEls.delete(h.id)
            }}
            className="group/hs absolute left-0 top-0 z-10"
            style={{ visibility: 'hidden' }}
          >
            <button
              onClick={() => {
                setActive((a) => (a === h.id ? null : h.id))
                audio.blip(1250)
              }}
              onMouseEnter={() => audio.blip(1800)}
              data-cursor="hover"
              data-cursor-label="Open"
              aria-label={`${h.label}: ${h.value}`}
              aria-expanded={active === h.id}
              className="relative -ml-3 -mt-3 grid h-6 w-6 place-items-center"
            >
              <span className="pulse-ring absolute inset-0 rounded-full border border-crimson" />
              <span className={`h-2 w-2 rounded-full transition-all duration-300 ${active === h.id ? 'scale-150 bg-white' : 'bg-crimson'}`} />
            </button>
            <div className="pointer-events-none absolute top-0 flex -translate-y-1/2 items-center gap-3 whitespace-nowrap left-4 group-data-[side=left]/hs:left-auto group-data-[side=left]/hs:right-4 group-data-[side=left]/hs:flex-row-reverse">
              <span className="block h-px w-10 bg-silver/50 md:w-16" />
              <span className="group-data-[side=left]/hs:text-right">
                <span className="mono-label block text-[9px] text-crimson">{h.value}</span>
                <span className="block font-wide text-[10px] font-bold uppercase tracking-[0.2em] text-silver md:text-[11px]">{h.label}</span>
              </span>
            </div>
          </div>
        ))}

        <AnimatePresence>
          {spot && (
            <motion.aside
              key={spot.id}
              className="absolute right-5 top-[16vh] z-20 w-[min(88vw,360px)] border-l border-crimson bg-noir/70 p-6 backdrop-blur-xl md:right-24 md:top-[18vh]"
              initial={{ opacity: 0, x: 40, clipPath: 'inset(0 100% 0 0)' }}
              animate={{ opacity: 1, x: 0, clipPath: 'inset(0 0% 0 0)' }}
              exit={{ opacity: 0, x: 20, clipPath: 'inset(0 0 0 100%)' }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              role="dialog"
              aria-label={spot.label}
            >
              <p className="mono-label text-[10px] text-crimson">{spot.value}</p>
              <h3 className="mt-2 font-display text-4xl uppercase text-silver">{spot.label}</h3>
              <p className="mt-3 text-sm leading-relaxed text-silver/70">{spot.text}</p>
              <button onClick={() => setActive(null)} data-cursor="hover" className="mono-label mt-5 text-[10px] text-steel hover:text-white">
                Close ✕
              </button>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}
