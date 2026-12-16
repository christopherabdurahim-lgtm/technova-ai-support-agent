import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../store'

export function Loader() {
  const progress = useStore((s) => s.progress)
  const label = useStore((s) => s.progressLabel)
  useEffect(() => {
    if (progress < 1) return
    const t = setTimeout(() => {
      const s = useStore.getState()
      if (s.introSeen) {
        s.setPhase('explore')
        useStore.setState({ toast: { kind: 'welcome', text: 'Welcome back to LUNÉA' } })
      } else s.setPhase('intro')
    }, 700)
    return () => clearTimeout(t)
  }, [progress])
  const pct = Math.round(progress * 100)
  return (
    <motion.div className="loader" initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 1.2, ease: [0.7, 0, 0.3, 1] } }} role="status" aria-live="polite">
      <div className="loader__mark">L</div>
      <div className="loader__bar">
        <motion.div className="loader__fill" animate={{ scaleX: progress }} transition={{ ease: [0.3, 0, 0.2, 1], duration: 0.8 }} />
      </div>
      <div className="loader__meta">
        <span>{label}</span>
        <span className="loader__pct">{String(pct).padStart(3, '0')}</span>
      </div>
    </motion.div>
  )
}
