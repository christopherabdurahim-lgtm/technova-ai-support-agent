"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Lock, ShoppingBag } from "lucide-react";
import type { ProductCard as Card } from "@/lib/catalog-shared";
import { cartCount, cartSubtotal, MAX_PER_LINE, useCart } from "@/stores/cart";
import { useCartSync } from "@/hooks/use-cart-sync";
import { useMoney, useSettings } from "@/components/providers/settings-provider";
import { QuantityStepper } from "@/components/ui/quantity";
import { ProductCard } from "@/components/product/product-card";
import { computeTotals } from "@/lib/pricing";

export function CartView({ suggestions }: { suggestions: Card[] }) {
  const lines = useCart((s) => s.lines);
  const hydrated = useCart((s) => s.hydrated);
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);
  const money = useMoney();
  const settings = useSettings();
  const { sync, notice } = useCartSync();
  const [methodId, setMethodId] = useState(settings.shippingMethods[0]?.id);
  useEffect(() => { if (hydrated) void sync(); }, [hydrated, sync]);

  const subtotal = cartSubtotal(lines);
  const totals = computeTotals({ subtotal, method: settings.shippingMethods.find((m) => m.id === methodId), taxRate: settings.taxRate, taxIncluded: settings.taxIncluded });

  if (!hydrated) return <div className="container-x min-h-[60vh] pt-40"><div className="skeleton h-16 w-64 rounded-xl" /></div>;

  return (
    <div className="container-x pt-32 md:pt-40">
      <div className="flex items-end justify-between border-b border-line pb-8">
        <h1 className="display text-6xl md:text-8xl">Your bag</h1>
        <span className="font-mono text-xs text-smoke">{cartCount(lines)} {cartCount(lines) === 1 ? "item" : "items"}</span>
      </div>
      {notice && <p className="mt-6 rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent" role="status">{notice}</p>}

      {lines.length === 0 ? (
        <div className="flex flex-col items-center py-28 text-center">
          <div className="grid size-24 place-items-center rounded-full border border-line"><ShoppingBag className="size-8 text-smoke" strokeWidth={1.2} /></div>
          <p className="mt-8 font-display text-4xl">Your bag is empty</p>
          <p className="mt-2 text-smoke">Discover the season&rsquo;s pieces and make them yours.</p>
          <Link href="/shop" className="btn btn-primary mt-8">Start shopping <ArrowRight className="size-4" /></Link>
        </div>
      ) : (
        <div className="grid gap-12 py-10 lg:grid-cols-[1fr_26rem]">
          <ul className="divide-y divide-line">
            <AnimatePresence initial={false}>
              {lines.map((l) => (
                <motion.li key={l.variantId} layout exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }} className="flex gap-5 overflow-hidden py-6 md:gap-8" data-testid="cart-page-line">
                  <Link href={`/product/${l.slug}`} className="relative aspect-[4/5] w-28 shrink-0 overflow-hidden rounded-2xl bg-panel md:w-40">
                    {l.image && <Image src={l.image} alt={l.name} fill sizes="160px" className="object-cover" />}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex flex-col gap-1 md:flex-row md:justify-between">
                      <div>
                        <Link href={`/product/${l.slug}`} className="font-display text-2xl hover:text-primary md:text-3xl">{l.name}</Link>
                        <p className="mt-1 text-sm text-smoke">{l.color} · Size {l.size}</p>
                        <p className="mt-1 font-mono text-xs text-mist">{money(l.price)} each</p>
                      </div>
                      <p className="font-mono tabular-nums md:text-lg">{money(l.price * l.quantity)}</p>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-4">
                      <QuantityStepper size="sm" value={l.quantity} max={Math.min(MAX_PER_LINE, l.maxQuantity)} onChange={(n) => setQuantity(l.variantId, n)} />
                      <button onClick={() => remove(l.variantId)} className="link-underline text-sm text-smoke hover:text-bone" data-testid="remove-line">Remove</button>
                    </div>
                    {l.quantity >= l.maxQuantity && <p className="mt-2 text-xs text-accent">Maximum available quantity reached.</p>}
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          <aside className="h-fit rounded-3xl border border-line p-6 lg:sticky lg:top-28">
            <h2 className="eyebrow !text-bone">Order summary</h2>
            <fieldset className="mt-6">
              <legend className="label">Estimate delivery</legend>
              <div className="space-y-2">
                {settings.shippingMethods.map((m) => (
                  <label key={m.id} className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line p-3 text-sm has-[:checked]:border-primary">
                    <span className="flex items-center gap-3">
                      <input type="radio" name="ship-est" checked={methodId === m.id} onChange={() => setMethodId(m.id)} className="accent-[var(--brand-primary)]" />
                      {m.label}
                    </span>
                    <span className="font-mono text-xs">{m.freeOver !== null && subtotal >= m.freeOver ? "Free" : m.price === 0 ? "Free" : money(m.price)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <dl className="mt-6 space-y-3 border-t border-line pt-6 text-sm">
              <div className="flex justify-between"><dt className="text-smoke">Subtotal</dt><dd className="font-mono">{money(totals.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-smoke">Shipping</dt><dd className="font-mono">{totals.shipping === 0 ? "Free" : money(totals.shipping)}</dd></div>
              <div className="flex justify-between"><dt className="text-smoke">{settings.taxIncluded ? `Incl. VAT (${settings.taxRate}%)` : `Tax (${settings.taxRate}%)`}</dt><dd className="font-mono">{money(totals.tax)}</dd></div>
              <div className="flex items-baseline justify-between border-t border-line pt-4"><dt className="eyebrow !text-bone">Total</dt><dd className="font-display text-3xl" data-testid="cart-total">{money(totals.total)}</dd></div>
            </dl>
            <Link href="/checkout" className="btn btn-primary mt-6 w-full" data-testid="cart-checkout">
              <Lock className="size-4" /> Secure checkout
            </Link>
            <Link href="/shop" className="link-underline mt-4 block text-center text-sm text-smoke">Continue shopping</Link>
          </aside>
        </div>
      )}

      {suggestions.length > 0 && (
        <section className="border-t border-line py-20">
          <h2 className="display mb-10 text-4xl md:text-6xl">You might also love</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-4 md:gap-x-6">
            {suggestions.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
