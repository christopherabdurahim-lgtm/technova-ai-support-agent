"use client";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useCatalog, useI18n } from "./providers";
import { useHydrated, useShop, type CartLine } from "@/store/shop";
import { IconClose, IconGift, IconMinus, IconPlus } from "./icons";
import { useScrollLock } from "./smooth-scroll";
import type { Product } from "@/lib/types";

/** Resolves cart lines against the live catalogue (client display only — the server re-prices). */
export function useCartLines() {
  const { byId, brandOf } = useCatalog();
  const cart = useShop((s) => s.cart);
  const hydrated = useHydrated();
  const lines = (hydrated ? cart : [])
    .map((l) => {
      if (l.kind === "giftcard") return { line: l, product: null as Product | null, brand: "LUXÉ", unit: l.amount ?? 0, stock: 99 };
      const p = byId(l.productId);
      const v = p?.variants.find((x) => x.ml === l.ml);
      if (!p || !v) return null;
      return { line: l, product: p, brand: brandOf(p)?.name ?? "", unit: v.price, stock: v.stock };
    })
    .filter(Boolean) as { line: CartLine; product: Product | null; brand: string; unit: number; stock: number }[];
  const subtotal = lines.reduce((s, l) => s + l.unit * l.line.qty, 0);
  return { lines, subtotal, hydrated };
}

export function QtyStepper({ value, onChange, max = 10 }: { value: number; onChange(n: number): void; max?: number }) {
  return (
    <div className="inline-flex items-center border border-ivory/15">
      <button className="grid h-8 w-8 place-items-center hover:text-gold disabled:opacity-30" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="−">
        <IconMinus width={14} />
      </button>
      <span className="w-7 text-center text-sm tabular-nums" aria-live="polite">{value}</span>
      <button className="grid h-8 w-8 place-items-center hover:text-gold disabled:opacity-30" onClick={() => onChange(value + 1)} disabled={value >= Math.min(10, max)} aria-label="+">
        <IconPlus width={14} />
      </button>
    </div>
  );
}

export function CartDrawer() {
  const { t, price, tx } = useI18n();
  const open = useShop((s) => s.cartOpen);
  const setOpen = useShop((s) => s.setCartOpen);
  const setQty = useShop((s) => s.setQty);
  const remove = useShop((s) => s.removeLine);
  const { lines, subtotal } = useCartLines();
  useScrollLock(open);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={t.cart.title}
            data-lenis-prevent
            className="fixed top-0 right-0 bottom-0 z-[71] flex w-full max-w-[460px] flex-col border-l border-gold/15 bg-coal"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center justify-between border-b border-ivory/10 px-7 py-6">
              <h2 className="font-display text-3xl">{t.cart.title}</h2>
              <button onClick={() => setOpen(false)} aria-label={t.common.close} className="hover:text-gold">
                <IconClose width={24} height={24} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-7 py-4">
              {lines.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-6 text-center">
                  <p className="font-display text-2xl text-ivory/70">{t.cart.empty}</p>
                  <Link href="/collection" onClick={() => setOpen(false)} className="btn btn-ghost">{t.cart.continue}</Link>
                </div>
              ) : (
                <ul className="divide-y divide-ivory/10">
                  {lines.map(({ line, product, brand, unit, stock }, i) => (
                    <motion.li key={line.key} className="flex gap-4 py-5" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.05 }}>
                      <div className="product-stage relative h-28 w-22 shrink-0 overflow-hidden" style={{ ["--tint" as string]: product?.bottle.liquid ?? "#c8a86b" }}>
                        {product ? (
                          <Image src={product.images[0]} alt={`${brand} ${product.name}`} fill sizes="90px" className="object-contain p-1" />
                        ) : (
                          <div className="grid h-full place-items-center text-gold"><IconGift width={32} height={32} /></div>
                        )}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <p className="eyebrow !text-[9px]">{brand}</p>
                        {product ? (
                          <Link href={`/product/${product.slug}`} onClick={() => setOpen(false)} className="font-display truncate text-xl hover:text-gold">{product.name}</Link>
                        ) : (
                          <p className="font-display text-xl">{t.cart.giftcard}{line.recipient ? ` — ${line.recipient}` : ""}</p>
                        )}
                        <p className="mt-0.5 text-xs text-ivory/50">{product ? `${line.ml} ${t.common.ml} · ${product.concentration}` : tx({ en: "Digital card", ru: "Электронная карта", uz: "Elektron karta" })}</p>
                        <div className="mt-auto flex items-center justify-between pt-3">
                          <QtyStepper value={line.qty} max={stock} onChange={(n) => setQty(line.key, n)} />
                          <div className="text-right">
                            <p className="text-sm tabular-nums">{price(unit * line.qty)}</p>
                            <button onClick={() => remove(line.key)} className="text-[10px] tracking-[0.2em] text-ivory/40 uppercase hover:text-gold">{t.cart.remove}</button>
                          </div>
                        </div>
                      </div>
                    </motion.li>
                  ))}
                </ul>
              )}
            </div>
            {lines.length > 0 && (
              <div className="border-t border-ivory/10 px-7 py-6">
                <div className="mb-1 flex items-baseline justify-between">
                  <span className="label text-ivory/60">{t.cart.subtotal}</span>
                  <span className="font-display text-2xl tabular-nums">{price(subtotal)}</span>
                </div>
                <p className="mb-5 text-xs text-ivory/40">{t.cart.shippingNote}</p>
                <Link href="/checkout" onClick={() => setOpen(false)} className="btn btn-gold w-full" data-testid="go-checkout">{t.cart.checkout}</Link>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
