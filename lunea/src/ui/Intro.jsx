import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../store'

const LETTERS = ['L', 'U', 'N', 'É', 'A']
const ease = [0.6, 0, 0.2, 1]

export function Intro() {
  const phase = useStore((s) => s.phase)
  const [step, setStep] = useState(0)
  const [withSound, setWithSound] = useState(true)
  const entering = phase === 'entering'

  useEffect(() => {
    const ts = [setTimeout(() => setStep(1), 700), setTimeout(() => setStep(2), 2100), setTimeout(() => setStep(3), 3600)]
    return () => ts.forEach(clearTimeout)
  }, [])

  const enter = () => {
    const s = useStore.getState()
    if (withSound && !s.sound) s.toggleSound()
    s.setPhase('entering')
  }
  const skip = () => {
    const s = useStore.getState()
    s.markIntroSeen()
    s.setPhase('explore')
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') skip()
      if (e.key === 'Enter' && step >= 3 && !entering) enter()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <motion.div className={`intro ${entering ? 'intro--entering' : ''}`} initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 1 } }}>
      <motion.div className="intro__veil" animate={{ opacity: entering ? 0 : 1 }} transition={{ duration: 2.4, ease }} />
      <div className="letterbox letterbox--top" />
      <div className="letterbox letterbox--bottom" />

      <AnimatePresence>
        {!entering && (
          <motion.div className="intro__stage" exit={{ opacity: 0, scale: 1.04, filter: 'blur(6px)', transition: { duration: 1.4, ease } }}>
            <motion.div
              className="intro__light"
              initial={{ opacity: 0, scale: 0.2 }}
              animate={step >= 1 ? { opacity: [0, 1, 0.75], scale: [0.2, 1, 0.9] } : {}}
              transition={{ duration: 2.4, ease }}
            />
            <h1 className="intro__logo" aria-label="LUNÉA">
              {LETTERS.map((l, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, y: 18, filter: 'blur(14px)' }}
                  animate={step >= 2 ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
                  transition={{ duration: 1.6, delay: i * 0.14, ease }}
                >
                  {l}
                </motion.span>
              ))}
            </h1>
            <motion.div className="intro__rule" initial={{ scaleX: 0 }} animate={step >= 2 ? { scaleX: 1 } : {}} transition={{ duration: 1.8, delay: 0.6, ease }} />
            <motion.p className="intro__tag" initial={{ opacity: 0, letterSpacing: '0.2em' }} animate={step >= 3 ? { opacity: 1, letterSpacing: '0.42em' } : {}} transition={{ duration: 1.6, ease }}>
              THE WORLD OF FINE FRAGRANCES
            </motion.p>
            <motion.div className="intro__actions" initial={{ opacity: 0, y: 10 }} animate={step >= 3 ? { opacity: 1, y: 0 } : {}} transition={{ duration: 1.2, delay: 0.5, ease }}>
              <button className="btn-enter" onClick={enter} disabled={step < 3}>
                <span>ENTER THE EXPERIENCE</span>
              </button>
              <button className="sound-choice" onClick={() => setWithSound((v) => !v)} aria-pressed={withSound}>
                <SoundBars on={withSound} /> {withSound ? 'Sound on' : 'Sound off'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {entering && (
          <motion.div className="intro__caption" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: 1.2, duration: 1.4 }}>
            <span className="kicker">00 — Rue de la Lune, Paris</span>
            <span className="intro__caption-title">The Entrance</span>
          </motion.div>
        )}
      </AnimatePresence>

      <button className="skip" onClick={skip}>
        SKIP INTRO <span aria-hidden>→</span>
      </button>
    </motion.div>
  )
}

export function SoundBars({ on }) {
  return (
    <span className={`bars ${on ? 'bars--on' : ''}`} aria-hidden>
      <i />
      <i />
      <i />
      <i />
    </span>
  )
}
