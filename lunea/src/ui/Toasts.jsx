import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore, HIDDEN_TOTAL } from '../store'
import { PRODUCT_BY_ID } from '../data/products'
import { sfx } from '../lib/audio'

export function Toasts() {
  const toast = useStore((s) => s.toast)
  const found = useStore((s) => s.justDiscovered)
  const count = useStore((s) => s.discovered.length)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => useStore.setState({ toast: null }), 3200)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    if (!found) return
    sfx('discover')
    const t = setTimeout(() => useStore.getState().clearJustDiscovered(), 4200)
    return () => clearTimeout(t)
  }, [found])

  return (
    <div className="toasts" aria-live="polite">
      <AnimatePresence>
        {found && (
          <motion.div key={'f' + found} className="toast toast--found" initial={{ opacity: 0, y: -16, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.9 }}>
            <span className="kicker">✦ Hidden piece discovered · {count}/{HIDDEN_TOTAL}</span>
            <strong>{PRODUCT_BY_ID[found].name}</strong>
          </motion.div>
        )}
        {toast && (
          <motion.div key={toast.text} className="toast" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.6 }}>
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
