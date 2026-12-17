import { useEffect, useState } from 'react'
import { useCart } from '../store/cart'
import { productById, money } from '../data/products'
import { Drawer, CloseButton } from './Drawer'
import { BagArt } from './BagArt'

export function ProductDrawer() {
  const id = useCart((s) => s.detail)
  const show = useCart((s) => s.showDetail)
  const add = useCart((s) => s.add)
  const setOpen = useCart((s) => s.setOpen)
  const [opt, setOpt] = useState(0)
  const [qty, setQty] = useState(1)
  const [last, setLast] = useState(id)
  if (id && id !== last) setLast(id)
  const p = last ? productById(last) : null

  useEffect(() => {
    setOpt(0)
    setQty(1)
  }, [id])

  const close = () => show(null)
  if (!p) return <Drawer open={false} onClose={close} label="Product details">{null}</Drawer>
  const price = p.price + p.options[opt].delta

  return (
    <Drawer open={!!id} onClose={close} label={`${p.name} details`} width="md:w-[36rem]">
      <div className="flex items-center justify-between px-7 pt-7">
        <span className="eyebrow opacity-60">{p.index} / 04</span>
        <CloseButton onClick={close} />
      </div>
      <div className="dr-in relative mx-7 mt-5 grid h-56 place-items-center overflow-hidden rounded-3xl" style={{ background: p.tone }}>
        <span className="font-giant absolute -bottom-6 left-4 text-[7rem] text-ink/[0.08]">{p.giant}</span>
        <div className="relative h-40 w-28">
          <BagArt tone={p.accent} band="#efe7da" label={p.short === 'Beans' ? 'Dark' : p.short.slice(0, 6)} />
        </div>
      </div>
      <div className="flex-1 px-7 pb-8 pt-7">
        <h3 className="dr-in font-headline text-5xl uppercase">{p.name}</h3>
        <p className="dr-in font-serif-soft mt-3 text-xl italic opacity-80">{p.tagline}</p>
        <p className="dr-in mt-5 leading-relaxed opacity-80">{p.description}</p>
        <dl className="dr-in mt-6 grid grid-cols-2 gap-4 border-y border-ink/10 py-5 text-sm">
          <div>
            <dt className="eyebrow text-[0.58rem] opacity-60">Origin</dt>
            <dd className="mt-1">{p.origin}</dd>
          </div>
          <div>
            <dt className="eyebrow text-[0.58rem] opacity-60">Process</dt>
            <dd className="mt-1">{p.process}</dd>
          </div>
        </dl>
        <div className="dr-in mt-6 space-y-3">
          {p.notes.map((n) => (
            <div key={n.label} className="flex items-center gap-4 text-sm">
              <span className="w-24 opacity-70">{n.label}</span>
              <span className="h-[3px] flex-1 overflow-hidden rounded bg-ink/10">
                <span className="block h-full bg-rust" style={{ width: `${n.value * 100}%` }} />
              </span>
            </div>
          ))}
        </div>
        <fieldset className="dr-in mt-7">
          <legend className="eyebrow mb-3 text-[0.58rem] opacity-60">Choose</legend>
          <div className="flex flex-wrap gap-2">
            {p.options.map((o, i) => (
              <button
                key={o.label}
                onClick={() => setOpt(i)}
                data-cursor="hover"
                aria-pressed={opt === i}
                className={`pill border px-4 py-2.5 ${opt === i ? 'border-ink bg-ink text-cream' : 'border-ink/20 hover:border-ink'}`}
              >
                {o.label}
                {o.delta > 0 && <span className="opacity-60">+{money(o.delta)}</span>}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="dr-in mt-8 flex items-center gap-4">
          <div className="flex items-center rounded-full border border-ink/20">
            <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity" className="h-12 w-12 text-lg">−</button>
            <span className="w-6 text-center font-semibold" aria-live="polite">{qty}</span>
            <button onClick={() => setQty(qty + 1)} aria-label="Increase quantity" className="h-12 w-12 text-lg">+</button>
          </div>
          <button
            onClick={() => {
              add(p.id, p.options[opt].label, qty)
              close()
              setTimeout(() => setOpen(true), 500)
            }}
            data-cursor="hover"
            className="pill flex-1 justify-between bg-ink px-6 py-4 text-cream hover:bg-rust"
          >
            <span>Add to cart</span>
            <span>{money(price * qty)}</span>
          </button>
        </div>
      </div>
    </Drawer>
  )
}
