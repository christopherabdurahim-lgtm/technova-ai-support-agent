import { useEffect, useRef } from 'react'
import { gsap } from '../lib/scroll'
import { isTouch } from '../lib/story'
import { useCart } from '../store/cart'
import { money, productById, type ProductId } from '../data/products'
import { BagArt } from './BagArt'

const CARDS: { id: ProductId; kicker: string; title: string; tone: string; band: string; label: string; pos: string }[] = [
  { id: 'espresso', kicker: 'Origin', title: 'Huila & Sidama', tone: '#c9907a', band: '#f4e9dc', label: 'House', pos: 'left-[4%] top-[47%] md:left-[44%] md:top-[18%]' },
  { id: 'latte', kicker: 'Flavor', title: 'Burnt caramel', tone: '#5ea39a', band: '#eef4ef', label: 'Sweet', pos: 'right-[4%] top-[44%] md:right-[9%] md:top-[30%]' },
  { id: 'beans', kicker: 'Roast', title: 'Second crack', tone: '#2b1810', band: '#efe7da', label: 'Dark', pos: 'hidden md:block md:left-[47%] md:bottom-[13%]' },
]

export function SipCards() {
  const wrap = useRef<HTMLDivElement>(null!)
  const show = useCart((s) => s.showDetail)

  useEffect(() => {
    if (isTouch()) return
    const cards = wrap.current.querySelectorAll<HTMLElement>('.sip-float')
    const setters = Array.from(cards).map((c) => ({
      x: gsap.quickTo(c, 'x', { duration: 1.2, ease: 'power3.out' }),
      y: gsap.quickTo(c, 'y', { duration: 1.2, ease: 'power3.out' }),
    }))
    const move = (e: PointerEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5
      const ny = e.clientY / window.innerHeight - 0.5
      setters.forEach((s, i) => {
        const d = [26, -34, 18][i]
        s.x(nx * d)
        s.y(ny * d)
      })
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [])

  return (
    <div ref={wrap} className="pointer-events-none absolute inset-0 [perspective:1200px]">
      {CARDS.map((c) => {
        const p = productById(c.id)
        return (
          <div key={c.id} className={`sip-float absolute ${c.pos}`}>
            <button
              onClick={() => show(c.id)}
              data-cursor="view"
              className="sip-card pointer-events-auto block w-[29vw] max-w-[11.5rem] rounded-2xl border border-white/40 bg-paper/80 p-3 text-left text-ink shadow-[0_30px_60px_-20px_rgba(40,12,4,0.55)] backdrop-blur-md transition-[box-shadow] duration-500 [transform-style:preserve-3d] hover:shadow-[0_40px_80px_-20px_rgba(40,12,4,0.7)] md:w-[11.5rem]"
            >
              <div className="flex items-center justify-between">
                <span className="eyebrow text-[0.55rem]">{c.kicker}</span>
                <span className="h-1.5 w-1.5 rounded-full bg-rust" />
              </div>
              <div className="mx-auto my-2 h-20 w-16 md:h-28 md:w-20">
                <BagArt tone={c.tone} band={c.band} label={c.label} />
              </div>
              <p className="text-[0.7rem] leading-tight opacity-70">{c.title}</p>
              <div className="mt-1 flex items-end justify-between">
                <span className="text-[0.8rem] font-semibold leading-tight">{p.short}</span>
                <span className="text-[0.8rem] font-semibold">{money(p.price)}</span>
              </div>
            </button>
          </div>
        )
      })}
    </div>
  )
}
