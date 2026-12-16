import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useStore, isTouch, fx } from '../store'
import { PRODUCT_BY_ID, formatPrice } from '../data/products'
import { DISPLAYS, ROOMS } from '../data/world'
import { Heart } from './Hud'
import { sfx } from '../lib/audio'

gsap.registerPlugin(ScrollTrigger)
const ease = [0.6, 0, 0.2, 1]

const SHAPE = {
  monolith: 'Monolith flacon, hand-polished rectangular crystal',
  lune: 'Lune flacon, a crystal full moon on a metal foot',
  obelisk: 'Obelisk flacon, six-sided faceted crystal',
  amphora: 'Amphora flacon, mouth-blown curved glass',
  orb: 'Orb flacon, heavy spherical crystal',
  flacon: 'Classic flacon with sculpted shoulders',
  facet: 'Octagonal flacon with a thick glass base',
}
const CAP = { gold: 'Champagne-gold cap', silver: 'Brushed silver cap', bronze: 'Dark bronze cap', black: 'Lacquered black cap', crystal: 'Cut-crystal stopper' }

function siblings(id) {
  const p = PRODUCT_BY_ID[id]
  return DISPLAYS.filter((d) => d.room === p.room && (!PRODUCT_BY_ID[d.product].hidden || useStore.getState().discovered.includes(d.product))).map((d) => d.product)
}

export function ProductPanel() {
  const focused = useStore((s) => s.focused)
  const travelling = useStore((s) => s.travelling)
  const [shown, setShown] = useState(null)

  // reveal once the camera has arrived, so the bottle is in place first
  useEffect(() => {
    if (!focused) return setShown(null)
    if (!travelling) setShown(focused)
  }, [focused, travelling])

  return <AnimatePresence mode="wait">{shown && <Panel key={shown} id={shown} />}</AnimatePresence>
}

function Panel({ id }) {
  const p = PRODUCT_BY_ID[id]
  const sizes = Object.keys(p.prices).map(Number)
  const [size, setSize] = useState(sizes[sizes.length - 1])
  const wish = useStore((s) => s.wishlist.includes(id))
  const scroller = useRef()
  const sib = siblings(id)
  const k = sib.indexOf(id)
  const st = useStore.getState

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray('.reveal').forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 28,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, scroller: scroller.current, start: 'top 92%' },
        })
      })
      gsap.utils.toArray('.notes__bar').forEach((el, i) => {
        gsap.fromTo(
          el,
          { scaleX: 0 },
          { scaleX: 1, duration: 1.4, ease: 'power2.out', delay: i * 0.12, scrollTrigger: { trigger: el, scroller: scroller.current, start: 'top 95%' } },
        )
      })
    }, scroller)
    return () => ctx.revert()
  }, [id])

  const add = () => {
    st().addToBag(id, size)
    sfx('select')
    useStore.setState({ toast: { kind: 'bag', text: `${p.name} · ${size} ml added to your bag` } })
  }

  return (
    <motion.aside
      className="panel"
      initial={{ opacity: 0, x: isTouch ? 0 : 40, y: isTouch ? 40 : 0 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, x: isTouch ? 0 : 30, y: isTouch ? 30 : 0, transition: { duration: 0.35 } }}
      transition={{ duration: 0.9, ease }}
      aria-label={`${p.name} details`}
    >
      <div className="panel__top">
        <button className="txt-btn" onClick={() => st().closeFocus()}>
          ← Back<span className="hide-sm"> to {ROOMS[p.room].name}</span>
        </button>
        <div className="panel__pager">
          <button className="round-btn round-btn--sm" disabled={sib.length < 2} onClick={() => st().focusProduct(sib[(k - 1 + sib.length) % sib.length])} aria-label="Previous fragrance">
            ←
          </button>
          <span>
            {String(k + 1).padStart(2, '0')} / {String(sib.length).padStart(2, '0')}
          </span>
          <button className="round-btn round-btn--sm" disabled={sib.length < 2} onClick={() => st().focusProduct(sib[(k + 1) % sib.length])} aria-label="Next fragrance">
            →
          </button>
        </div>
      </div>

      <div className="panel__scroll" ref={scroller}>
        <span className="kicker">
          LUNÉA · {p.collection}
          {p.limited && <em className="tag">{p.limited}</em>}
          {p.hidden && <em className="tag">Hidden piece</em>}
        </span>
        <h2 className="panel__name">{p.name}</h2>
        <p className="panel__conc">
          {p.concentration} · {p.family}
        </p>

        <div className="panel__buy">
          <div className="panel__price">{formatPrice(p.prices[size])}</div>
          <div className="sizes" role="radiogroup" aria-label="Volume">
            {sizes.map((s) => (
              <button key={s} role="radio" aria-checked={s === size} className={s === size ? 'on' : ''} onClick={() => setSize(s)}>
                {s} ml
              </button>
            ))}
          </div>
          <div className="panel__cta">
            <button className="btn-gold" onClick={add}>
              Add to bag
            </button>
            <button className={`icon-btn icon-btn--line ${wish ? 'on' : ''}`} onClick={() => st().toggleWish(id)} aria-pressed={wish} aria-label={wish ? 'Remove from wishlist' : 'Save to wishlist'}>
              <Heart filled={wish} />
            </button>
          </div>
        </div>

        <p className="panel__desc reveal">{p.description}</p>

        <div className="inspect reveal">
          <span>{isTouch ? 'Drag the flacon to turn it · Pinch to zoom' : 'Drag the flacon to turn it · Scroll over it to zoom'}</span>
          <div className="inspect__zoom">
            <button className="round-btn round-btn--sm" onClick={() => (fx.zoom = Math.max(0.55, fx.zoom * 0.8))} aria-label="Zoom in">
              +
            </button>
            <button className="round-btn round-btn--sm" onClick={() => (fx.zoom = Math.min(1.6, fx.zoom * 1.25))} aria-label="Zoom out">
              −
            </button>
          </div>
        </div>

        <section className="notes">
          <h3 className="section-title reveal">The composition</h3>
          {[
            ['Top', p.notes.top, 'The first impression'],
            ['Heart', p.notes.heart, 'After a few minutes'],
            ['Base', p.notes.base, 'What stays on the skin'],
          ].map(([tier, notes, sub], i) => (
            <div className="notes__tier reveal" key={tier}>
              <div className="notes__head">
                <span className="notes__label">{tier} notes</span>
                <span className="notes__sub">{sub}</span>
              </div>
              <div className="notes__bar" style={{ width: `${100 - i * 18}%` }} />
              <p className="notes__list">{notes.join(' · ')}</p>
            </div>
          ))}
        </section>

        <section className="details reveal">
          <h3 className="section-title">The flacon</h3>
          <dl>
            <dt>Volume</dt>
            <dd>{sizes.map((s) => `${s} ml`).join(' / ')}</dd>
            <dt>Concentration</dt>
            <dd>{p.concentration}</dd>
            <dt>Bottle</dt>
            <dd>{SHAPE[p.shape]}</dd>
            <dt>Cap</dt>
            <dd>{CAP[p.cap]}</dd>
            <dt>Made in</dt>
            <dd>Grasse & Paris, France</dd>
          </dl>
        </section>
        <p className="panel__fine reveal">Complimentary engraving and gift wrapping on every flacon.</p>
      </div>
    </motion.aside>
  )
}
