import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../store'
import { PRODUCT_BY_ID, formatPrice } from '../data/products'

const ease = [0.6, 0, 0.2, 1]

export function Bag() {
  const open = useStore((s) => s.bagOpen)
  const bag = useStore((s) => s.bag)
  const note = useStore((s) => s.checkoutNote)
  const st = useStore.getState
  const total = bag.reduce((a, l) => a + PRODUCT_BY_ID[l.id].prices[l.size] * l.qty, 0)
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => st().setBagOpen(false)} />
          <motion.aside className="drawer" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ duration: 0.8, ease }} aria-label="Your bag">
            <div className="drawer__head">
              <h2>Your bag</h2>
              <button className="txt-btn" onClick={() => st().setBagOpen(false)}>
                Close ✕
              </button>
            </div>
            {bag.length === 0 ? (
              <p className="drawer__empty">Your bag is empty. Wander the boutique and choose a fragrance that stays with you.</p>
            ) : (
              <ul className="lines">
                {bag.map((l) => {
                  const p = PRODUCT_BY_ID[l.id]
                  return (
                    <li key={l.id + l.size} className="line">
                      <span className="line__swatch" style={{ background: `radial-gradient(circle at 35% 30%, #fff8, ${p.liquid})` }} />
                      <div className="line__info">
                        <button className="line__name" onClick={() => (st().setBagOpen(false), st().focusProduct(l.id))}>
                          {p.name}
                        </button>
                        <span className="line__meta">
                          {p.concentration} · {l.size} ml
                        </span>
                        <div className="qty">
                          <button onClick={() => st().setQty(l.id, l.size, l.qty - 1)} aria-label="One less">
                            −
                          </button>
                          <span>{l.qty}</span>
                          <button onClick={() => st().setQty(l.id, l.size, l.qty + 1)} aria-label="One more">
                            +
                          </button>
                        </div>
                      </div>
                      <span className="line__price">{formatPrice(p.prices[l.size] * l.qty)}</span>
                    </li>
                  )
                })}
              </ul>
            )}
            {bag.length > 0 && (
              <div className="drawer__foot">
                <div className="total">
                  <span>Subtotal</span>
                  <span>{formatPrice(total)}</span>
                </div>
                <p className="drawer__fine">Complimentary samples and gift wrapping. Shipping calculated at checkout.</p>
                <button className="btn-gold btn-gold--wide" onClick={() => st().setCheckoutNote(true)}>
                  Proceed to checkout
                </button>
                {note && <p className="drawer__note">LUNÉA is a demonstration boutique — checkout is not connected, and nothing is charged.</p>}
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
