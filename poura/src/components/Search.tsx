import { useEffect, useMemo, useRef, useState } from 'react'
import { gsap, lockScroll } from '../lib/scroll'
import { useUI } from '../store/ui'
import { useCart } from '../store/cart'
import { PRODUCTS, money } from '../data/products'

export function Search() {
  const open = useUI((s) => s.search)
  const setOpen = useUI((s) => s.setSearch)
  const show = useCart((s) => s.showDetail)
  const root = useRef<HTMLDivElement>(null!)
  const input = useRef<HTMLInputElement>(null!)
  const [q, setQ] = useState('')
  const was = useRef(false)

  const results = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return PRODUCTS
    return PRODUCTS.filter((p) => [p.name, p.tagline, p.origin, p.process, p.description].join(' ').toLowerCase().includes(t))
  }, [q])

  useEffect(() => {
    if (open) {
      was.current = true
      lockScroll(true)
      gsap.set(root.current, { visibility: 'visible' })
      gsap.fromTo(root.current, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.8, ease: 'expo.inOut' })
      setTimeout(() => input.current.focus(), 300)
      const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
      window.addEventListener('keydown', onKey)
      return () => window.removeEventListener('keydown', onKey)
    } else if (was.current) {
      was.current = false
      lockScroll(false)
      gsap.to(root.current, { clipPath: 'inset(0 0 100% 0)', duration: 0.6, ease: 'expo.inOut', onComplete: () => gsap.set(root.current, { visibility: 'hidden' }) })
    }
  }, [open, setOpen])

  return (
    <div ref={root} className="fixed inset-0 z-[190] bg-ink px-[6vw] pt-28 text-cream" style={{ visibility: 'hidden' }} role="dialog" aria-label="Search the menu">
      <button onClick={() => setOpen(false)} className="eyebrow absolute right-[6vw] top-8 opacity-70 hover:opacity-100">Close ✕</button>
      <label className="eyebrow opacity-60" htmlFor="search">Search the menu</label>
      <input
        ref={input}
        id="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Caramel, Colombia, dark…"
        className="font-headline mt-3 w-full border-b border-cream/20 bg-transparent pb-4 text-[9vw] uppercase outline-none placeholder:text-cream/20 md:text-[5vw]"
      />
      <ul className="mt-8 divide-y divide-cream/10">
        {results.map((p) => (
          <li key={p.id}>
            <button
              onClick={() => {
                setOpen(false)
                setTimeout(() => show(p.id), 500)
              }}
              data-cursor="hover"
              className="group flex w-full items-baseline justify-between py-5 text-left"
            >
              <span className="flex items-baseline gap-5">
                <span className="eyebrow opacity-40">{p.index}</span>
                <span className="font-serif-soft text-2xl transition-transform duration-500 group-hover:translate-x-3 md:text-4xl">{p.name}</span>
              </span>
              <span className="opacity-70">{money(p.price)}</span>
            </button>
          </li>
        ))}
        {results.length === 0 && <li className="py-6 opacity-60">Nothing on the menu matches “{q}”.</li>}
      </ul>
    </div>
  )
}
