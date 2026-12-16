import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../store'
import { PRODUCTS, formatPrice } from '../data/products'
import { ROOMS, ROOM_ORDER } from '../data/world'
import { Heart } from './Hud'

const ease = [0.6, 0, 0.2, 1]

// A typographic index of the whole collection — an accessible alternative to wandering.
export function IndexOverlay() {
  const open = useStore((s) => s.indexOpen)
  const discovered = useStore((s) => s.discovered)
  const wishlist = useStore((s) => s.wishlist)
  const st = useStore.getState
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="index" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease }} role="dialog" aria-label="The collection">
          <div className="index__head">
            <span className="kicker">The collection</span>
            <button className="txt-btn" onClick={() => st().setIndexOpen(false)}>
              Close ✕
            </button>
          </div>
          <div className="index__body">
            {ROOM_ORDER.filter((r) => r !== 'entrance').map((rid, ri) => (
              <motion.section key={rid} className="index__room" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + ri * 0.06, duration: 0.8, ease }}>
                <h3>
                  <span className="kicker">{ROOMS[rid].index}</span> {ROOMS[rid].name}
                </h3>
                <ul>
                  {PRODUCTS.filter((p) => p.room === rid && !p.hidden).map((p) => (
                    <li key={p.id}>
                      <button onClick={() => (st().setIndexOpen(false), st().focusProduct(p.id))}>
                        <span className="index__dot" style={{ background: p.liquid }} />
                        <span className="index__name">{p.name}</span>
                        <span className="index__fam">{p.family}</span>
                        {wishlist.includes(p.id) && <Heart filled />}
                        <span className="index__price">from {formatPrice(Math.min(...Object.values(p.prices)))}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </motion.section>
            ))}
            <section className="index__room">
              <h3>
                <span className="kicker">✦</span> Hidden pieces
              </h3>
              <ul>
                {PRODUCTS.filter((p) => p.hidden).map((p) =>
                  discovered.includes(p.id) ? (
                    <li key={p.id}>
                      <button onClick={() => (st().setIndexOpen(false), st().focusProduct(p.id))}>
                        <span className="index__dot" style={{ background: p.liquid }} />
                        <span className="index__name">{p.name}</span>
                        <span className="index__fam">Found in {ROOMS[p.room].name}</span>
                        <span className="index__price">{formatPrice(Math.min(...Object.values(p.prices)))}</span>
                      </button>
                    </li>
                  ) : (
                    <li key={p.id} className="index__locked">
                      <span className="index__dot" />
                      <span className="index__name">Undiscovered</span>
                      <span className="index__fam">Somewhere in {ROOMS[p.room].name}</span>
                    </li>
                  ),
                )}
              </ul>
            </section>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
