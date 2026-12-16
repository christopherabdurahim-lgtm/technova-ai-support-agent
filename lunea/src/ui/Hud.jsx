import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore, HIDDEN_TOTAL, isTouch } from '../store'
import { ROOMS, ROOM_ORDER } from '../data/world'
import { SoundBars } from './Intro'
import { sfx } from '../lib/audio'

const ease = [0.6, 0, 0.2, 1]

export function Hud() {
  const room = useStore((s) => s.room)
  const mode = useStore((s) => s.mode)
  const focused = useStore((s) => s.focused)
  const travelling = useStore((s) => s.travelling)
  const sound = useStore((s) => s.sound)
  const bag = useStore((s) => s.bag)
  const wishlist = useStore((s) => s.wishlist)
  const discovered = useStore((s) => s.discovered)
  const autoplay = useStore((s) => s.autoplay)
  const st = useStore.getState
  const r = ROOMS[room]
  const i = ROOM_ORDER.indexOf(room)
  const bagCount = bag.reduce((a, l) => a + l.qty, 0)

  const go = (id) => {
    if (id === room && !focused) return
    sfx('select')
    st().goToRoom(id)
  }
  const step = (d) => go(ROOM_ORDER[(i + d + ROOM_ORDER.length) % ROOM_ORDER.length])

  // Guided autoplay: a slow cinematic tour.
  useEffect(() => {
    if (!autoplay || mode !== 'guided' || travelling || focused) return
    const t = setTimeout(() => step(1), 9000)
    return () => clearTimeout(t)
  }, [autoplay, mode, travelling, focused, room]) // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard: arrows/space for the guided tour, G/F to switch modes, Esc to close.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea, select')) return
      const s = st()
      if (e.key === 'Escape') {
        if (s.bagOpen) return s.setBagOpen(false)
        if (s.indexOpen) return s.setIndexOpen(false)
        if (s.focused) return s.closeFocus()
      }
      if (s.focused || s.bagOpen || s.indexOpen) return
      if (s.mode === 'guided' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) step(e.key === 'ArrowRight' ? 1 : -1)
      if (e.key === 'g') s.setMode('guided')
      if (e.key === 'f') s.setMode('free')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // Touch: horizontal swipe moves between rooms in guided mode.
  const swipe = useRef(null)
  useEffect(() => {
    if (!isTouch) return
    const start = (e) => {
      if (e.target.tagName !== 'CANVAS') return
      swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() }
    }
    const end = (e) => {
      const s0 = swipe.current
      swipe.current = null
      const s = st()
      if (!s0 || s.mode !== 'guided' || s.focused || s.travelling) return
      const dx = e.changedTouches[0].clientX - s0.x
      const dy = e.changedTouches[0].clientY - s0.y
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - s0.t < 700) step(dx < 0 ? 1 : -1)
    }
    window.addEventListener('touchstart', start, { passive: true })
    window.addEventListener('touchend', end, { passive: true })
    return () => {
      window.removeEventListener('touchstart', start)
      window.removeEventListener('touchend', end)
    }
  })

  return (
    <div className={`hud ${focused ? 'hud--focus' : ''}`}>
      <header className="topbar">
        <button className="brand" onClick={() => go('gallery')} aria-label="LUNÉA — back to the Grand Gallery">
          <span className="brand__name">LUNÉA</span>
          <span className="brand__sub">PARFUMERIE · PARIS</span>
        </button>
        <AnimatePresence mode="wait">
          <motion.div key={room} className="topbar__room" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.6, ease }}>
            <span className="kicker">{r.index}</span> {r.name}
          </motion.div>
        </AnimatePresence>
        <nav className="topbar__actions">
          <button className="txt-btn hide-sm" onClick={() => st().setIndexOpen(true)}>
            Collection
          </button>
          <button className="icon-btn" onClick={() => st().setIndexOpen(true)} aria-label={`Wishlist, ${wishlist.length} saved`}>
            <Heart filled={wishlist.length > 0} />
            {wishlist.length > 0 && <span className="badge">{wishlist.length}</span>}
          </button>
          <button className="icon-btn" onClick={() => st().setBagOpen(true)} aria-label={`Bag, ${bagCount} items`}>
            <BagIcon />
            {bagCount > 0 && <span className="badge">{bagCount}</span>}
          </button>
          <button className="icon-btn" onClick={() => st().toggleSound()} aria-label={sound ? 'Mute ambience' : 'Play ambience'} aria-pressed={sound}>
            <SoundBars on={sound} />
          </button>
        </nav>
      </header>

      <AnimatePresence mode="wait">
        {!focused && !travelling && (
          <motion.section key={room} className="caption" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8, transition: { duration: 0.4 } }} transition={{ duration: 1.1, delay: 0.15, ease }}>
            <span className="kicker">
              {r.index} — {r.subtitle}
            </span>
            <h2 className="caption__title">{r.name}</h2>
            <p className="caption__line">{r.line}</p>
          </motion.section>
        )}
      </AnimatePresence>

      <div className="secrets" title="Hidden pieces discovered">
        <span className="secrets__dots">
          {Array.from({ length: HIDDEN_TOTAL }).map((_, k) => (
            <i key={k} className={k < discovered.length ? 'on' : ''} />
          ))}
        </span>
        <span>
          {discovered.length}/{HIDDEN_TOTAL} hidden pieces
        </span>
      </div>

      <footer className="dock">
        <div className="mode" role="radiogroup" aria-label="Navigation mode">
          <button role="radio" aria-checked={mode === 'guided'} className={mode === 'guided' ? 'on' : ''} onClick={() => st().setMode('guided')}>
            Guided
          </button>
          <button role="radio" aria-checked={mode === 'free'} className={mode === 'free' ? 'on' : ''} onClick={() => st().setMode('free')}>
            Free
          </button>
          <span className="mode__thumb" style={{ transform: `translateX(${mode === 'guided' ? 0 : 100}%)` }} />
        </div>

        <ol className="chapters" aria-label="Rooms">
          {ROOM_ORDER.map((id) => (
            <li key={id}>
              <button className={id === room ? 'on' : ''} onClick={() => go(id)} aria-current={id === room ? 'location' : undefined}>
                <span className="chapters__index">{ROOMS[id].index}</span>
                <span className="chapters__name">{ROOMS[id].name}</span>
              </button>
            </li>
          ))}
        </ol>

        {mode === 'guided' ? (
          <div className="tour">
            <button className="round-btn" onClick={() => step(-1)} aria-label="Previous room">
              ←
            </button>
            <button className={`round-btn round-btn--play ${autoplay ? 'on' : ''}`} onClick={() => st().setAutoplay(!autoplay)} aria-label={autoplay ? 'Pause tour' : 'Play the tour'}>
              {autoplay ? '❚❚' : '▶'}
            </button>
            <button className="round-btn" onClick={() => step(1)} aria-label="Next room">
              →
            </button>
          </div>
        ) : (
          <p className="hint">{isTouch ? 'Drag to look · Pinch to zoom' : 'Drag to look · Scroll to zoom · WASD to walk'}</p>
        )}
      </footer>
    </div>
  )
}

export function Heart({ filled }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <path d="M12 20.5s-7.5-4.6-9.3-9.2C1.5 8 3.6 4.5 7.1 4.5c2 0 3.6 1.1 4.9 2.9 1.3-1.8 2.9-2.9 4.9-2.9 3.5 0 5.6 3.5 4.4 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}
export function BagIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <path d="M5 8h14l-1.2 12.5H6.2L5 8z" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}
