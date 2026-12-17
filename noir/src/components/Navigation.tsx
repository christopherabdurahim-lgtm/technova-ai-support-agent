import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import gsap from 'gsap'
import { Logo } from './Logo'
import { Magnetic } from './Magnetic'
import { story, SCENES } from '../lib/state'
import { lenis, scrollToEl } from '../lib/scroll'
import { audio } from '../lib/audio'

const TITLES = ['The Arrival', 'The Machine', 'Design Philosophy', 'Performance', 'The Interior', 'The Reveal']
const EXPO = [0.16, 1, 0.3, 1] as const

export function Navigation() {
  const [open, setOpen] = useState(false)
  const [sound, setSound] = useState(false)
  const readout = useRef<HTMLSpanElement>(null)
  const num = useRef<HTMLSpanElement>(null)

  // live scene readout, written straight to the DOM
  useEffect(() => {
    let last = -1
    const tick = () => {
      const i = Math.min(5, Math.floor(story.s + 0.001))
      if (i === last || !readout.current) return
      last = i
      gsap.fromTo(readout.current, { yPercent: 100 }, { yPercent: 0, duration: 0.7, ease: 'expo.out' })
      readout.current.textContent = TITLES[i]
      if (num.current) num.current.textContent = `0${i + 1}`
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [])

  useEffect(() => {
    if (open) lenis?.stop()
    else lenis?.start()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])

  const go = (id: string) => {
    setOpen(false)
    audio.blip(900)
    setTimeout(() => scrollToEl(`#${id}`, 2), 650)
  }

  const toggleSound = () => {
    const next = !sound
    setSound(next)
    audio.toggle(next)
  }

  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-[80] ${open ? '' : 'mix-blend-difference'} flex items-center justify-between px-5 py-5 md:px-10 md:py-7`}>
        <button onClick={() => scrollToEl(0)} data-cursor="hover" aria-label="NOIR — back to top" className="text-silver">
          <Logo className="w-[74px] md:w-[92px]" strokeWidth={3} />
        </button>

        <div className="pointer-events-none absolute left-1/2 hidden -translate-x-1/2 items-center gap-4 md:flex">
          <span ref={num} className="mono-label text-crimson">01</span>
          <span className="h-px w-8 bg-silver/30" />
          <span className="block h-[14px] overflow-hidden">
            <span ref={readout} className="mono-label block text-silver">The Arrival</span>
          </span>
        </div>

        <div className="flex items-center gap-3 md:gap-6">
          <button
            onClick={toggleSound}
            data-cursor="hover"
            aria-pressed={sound}
            aria-label={sound ? 'Mute ambient sound' : 'Play ambient sound'}
            className="flex items-center gap-3 px-2 py-2"
          >
            <span className="flex h-3 items-end gap-[3px]" aria-hidden>
              {[0.5, 1, 0.7, 0.9].map((h, i) => (
                <motion.span
                  key={i}
                  className="block w-[2px] bg-silver"
                  animate={sound ? { height: ['30%', '100%', '45%', '85%', '30%'] } : { height: `${h * 30}%` }}
                  transition={sound ? { duration: 0.9 + i * 0.15, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.4 }}
                />
              ))}
            </span>
            <span className="mono-label hidden text-[10px] text-silver/80 sm:inline">{sound ? 'Sound on' : 'Sound off'}</span>
          </button>

          <Magnetic>
            <button
              onClick={() => {
                setOpen((o) => !o)
                audio.blip(open ? 700 : 1100)
              }}
              data-cursor="hover"
              aria-expanded={open}
              aria-controls="menu"
              className="group flex items-center gap-3 rounded-full border border-silver/25 py-3 pl-5 pr-4 transition-colors duration-500 hover:border-crimson"
            >
              <span className="mono-label text-[10px] text-silver">{open ? 'Close' : 'Menu'}</span>
              <span className="relative block h-3 w-5" aria-hidden>
                <span className={`absolute left-0 h-px w-full bg-silver transition-all duration-500 ${open ? 'top-1/2 rotate-45' : 'top-0.5'}`} />
                <span className={`absolute left-0 h-px bg-crimson transition-all duration-500 ${open ? 'top-1/2 w-full -rotate-45' : 'bottom-0.5 w-3 group-hover:w-full'}`} />
              </span>
            </button>
          </Magnetic>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div id="menu" role="dialog" aria-modal="true" aria-label="Site menu" className="fixed inset-0 z-[75]" initial="hidden" animate="show" exit="hidden">
            <motion.div
              className="absolute inset-0 bg-crimson"
              variants={{ hidden: { clipPath: 'inset(0 0 100% 0)' }, show: { clipPath: 'inset(0 0 0% 0)' } }}
              transition={{ duration: 0.8, ease: EXPO }}
            />
            <motion.div
              className="carbon-bg absolute inset-0"
              variants={{ hidden: { clipPath: 'inset(0 0 100% 0)' }, show: { clipPath: 'inset(0 0 0% 0)' } }}
              transition={{ duration: 0.9, ease: EXPO, delay: 0.12 }}
            />
            <div className="relative flex h-full flex-col justify-between px-5 pb-8 pt-28 md:flex-row md:items-end md:px-10 md:pb-12">
              <ol className="space-y-1 md:space-y-0">
                {SCENES.map((id, i) => (
                  <li key={id} className="overflow-hidden">
                    <motion.button
                      onClick={() => go(id)}
                      onMouseEnter={() => audio.blip(1600 + i * 120)}
                      data-cursor="hover"
                      className="group flex items-baseline gap-4 text-left md:gap-6"
                      variants={{ hidden: { y: '110%' }, show: { y: '0%' } }}
                      transition={{ duration: 0.9, ease: EXPO, delay: 0.3 + i * 0.05 }}
                    >
                      <span className="mono-label w-6 text-crimson">0{i + 1}</span>
                      <span className="relative block overflow-hidden font-display text-[12vw] uppercase leading-[0.95] md:text-[6.6vw]">
                        <span className="chrome block transition-transform duration-700 ease-(--ease-expo) group-hover:-translate-y-full">{TITLES[i]}</span>
                        <span className="chrome-red absolute left-0 top-full block transition-transform duration-700 ease-(--ease-expo) group-hover:-translate-y-full">{TITLES[i]}</span>
                      </span>
                    </motion.button>
                  </li>
                ))}
              </ol>
              <motion.div
                className="max-w-xs space-y-6 md:text-right"
                variants={{ hidden: { opacity: 0, y: 30 }, show: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.8, ease: EXPO, delay: 0.6 }}
              >
                <p className="font-serif text-2xl italic text-silver md:text-3xl">The Spectre. Twelve cylinders, one intention.</p>
                <div className="mono-label space-y-1 text-[10px] text-steel">
                  <p>Private viewings by invitation</p>
                  <p>Monaco · Geneva · Tokyo</p>
                </div>
                <p className="mono-label text-[9px] text-steel/60">NOIR is a fictional marque. All figures are concept specifications.</p>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
