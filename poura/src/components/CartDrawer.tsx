import { useState } from 'react'
import { useCart, cartTotal, cartCount } from '../store/cart'
import { productById, money } from '../data/products'
import { Drawer, CloseButton } from './Drawer'
import { BagArt } from './BagArt'
import { scrollToTarget } from '../lib/scroll'

export function CartDrawer() {
  const { lines, open, setOpen, setQty, remove, clear } = useCart()
  const [placed, setPlaced] = useState<string | null>(null)
  const total = cartTotal(lines)
  const shipping = total === 0 || total >= 40 ? 0 : 4.9
  const close = () => {
    setOpen(false)
    setTimeout(() => setPlaced(null), 700)
  }

  return (
    <Drawer open={open} onClose={close} label="Shopping cart">
      <div className="flex items-center justify-between px-7 pt-7">
        <h3 className="font-headline text-3xl uppercase">
          Your cart <sup className="text-base opacity-50">{cartCount(lines)}</sup>
        </h3>
        <CloseButton onClick={close} />
      </div>

      {placed ? (
        <div className="dr-in flex flex-1 flex-col items-start justify-center px-7">
          <p className="eyebrow text-rust">Order {placed}</p>
          <h4 className="font-headline mt-3 text-6xl uppercase">Brewing.</h4>
          <p className="font-serif-soft mt-4 text-xl italic opacity-80">Thank you. We’ll have it ready at the bar in about eight minutes.</p>
          <p className="mt-3 text-sm opacity-60">This is a demo store, so no payment was taken.</p>
          <button onClick={close} className="pill mt-8 bg-ink px-6 py-3.5 text-cream">Back to the ritual</button>
        </div>
      ) : lines.length === 0 ? (
        <div className="dr-in flex flex-1 flex-col items-start justify-center px-7">
          <p className="font-serif-soft text-3xl italic">Your cup is empty.</p>
          <button
            onClick={() => {
              close()
              setTimeout(() => scrollToTarget('#collection'), 400)
            }}
            className="pill mt-6 bg-ink px-6 py-3.5 text-cream hover:bg-rust"
          >
            Find your cup
          </button>
        </div>
      ) : (
        <>
          <ul className="mt-6 flex-1 divide-y divide-ink/10 px-7">
            {lines.map((l) => {
              const p = productById(l.id)
              return (
                <li key={l.key} className="dr-in flex gap-4 py-5">
                  <div className="grid h-24 w-20 shrink-0 place-items-center rounded-2xl" style={{ background: p.tone }}>
                    <div className="h-16 w-12">
                      <BagArt tone={p.accent} label={p.short === 'Beans' ? 'Dark' : p.short.slice(0, 6)} />
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col">
                    <div className="flex justify-between gap-3">
                      <div>
                        <p className="font-semibold">{p.name}</p>
                        <p className="text-sm opacity-60">{l.option}</p>
                      </div>
                      <p className="font-semibold">{money(l.unitPrice * l.qty)}</p>
                    </div>
                    <div className="mt-auto flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-ink/15 text-sm">
                        <button onClick={() => setQty(l.key, l.qty - 1)} aria-label={`Decrease ${p.name}`} className="h-9 w-9">−</button>
                        <span className="w-5 text-center">{l.qty}</span>
                        <button onClick={() => setQty(l.key, l.qty + 1)} aria-label={`Increase ${p.name}`} className="h-9 w-9">+</button>
                      </div>
                      <button onClick={() => remove(l.key)} className="text-xs uppercase tracking-[0.18em] opacity-60 hover:opacity-100">Remove</button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
          <div className="dr-in border-t border-ink/10 bg-cream/60 px-7 py-6">
            <div className="flex justify-between text-sm opacity-70">
              <span>Subtotal</span>
              <span>{money(total)}</span>
            </div>
            <div className="mt-1 flex justify-between text-sm opacity-70">
              <span>Shipping</span>
              <span>{shipping === 0 ? 'Free' : money(shipping)}</span>
            </div>
            <div className="mt-3 flex justify-between text-lg font-semibold">
              <span>Total</span>
              <span>{money(total + shipping)}</span>
            </div>
            {total < 40 && <p className="mt-2 text-xs opacity-60">Free shipping from {money(40)}.</p>}
            <button
              onClick={() => {
                setPlaced('#' + Math.floor(1000 + Math.random() * 9000))
                clear()
              }}
              data-cursor="hover"
              className="pill mt-5 w-full justify-center bg-ink py-4 text-cream hover:bg-rust"
            >
              Place order
            </button>
          </div>
        </>
      )}
    </Drawer>
  )
}
