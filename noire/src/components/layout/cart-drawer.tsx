"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ShoppingBag, X } from "lucide-react";
import { useUI } from "@/stores/ui";
import { cartCount, cartSubtotal, MAX_PER_LINE, useCart } from "@/stores/cart";
import { useMoney, useSettings } from "@/components/providers/settings-provider";
import { useEscape, useLockScroll } from "@/hooks/use-lock-scroll";
import { useCartSync } from "@/hooks/use-cart-sync";
import { QuantityStepper } from "@/components/ui/quantity";

export function CartDrawer() {
  const open = useUI((s) => s.cartOpen);
  const setOpen = useUI((s) => s.setCartOpen);
  const lines = useCart((s) => s.lines);
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);
  const money = useMoney();
  const settings = useSettings();
  const { sync, notice } = useCartSync();
  const close = useCallback(() => setOpen(false), [setOpen]);
  useLockScroll(open);
  useEscape(close, open);
  useEffect(() => {
    if (open) void sync();
  }, [open, sync]);

  const subtotal = cartSubtotal(lines);
  const freeOver = settings.shippingMethods.find((m) => m.freeOver !== null)?.freeOver ?? null;
  const remaining = freeOver !== null ? Math.max(0, freeOver - subtotal) : null;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Shopping bag">
          <motion.button
            aria-label="Close bag"
            className="absolute inset-0 bg-ink/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          />
          <motion.aside
            className="glass-strong absolute bottom-0 right-0 top-0 flex w-full flex-col !border-y-0 !border-r-0 sm:w-[30rem]"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            data-lenis-prevent
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <div className="flex items-baseline gap-3">
                <h2 className="font-display text-3xl">Your bag</h2>
                <span className="font-mono text-xs text-smoke">({cartCount(lines)})</span>
              </div>
              <button onClick={close} aria-label="Close bag" className="grid size-10 place-items-center rounded-full border border-line transition hover:rotate-90 hover:border-bone">
                <X className="size-4" />
              </button>
            </div>

            {remaining !== null && lines.length > 0 && (
              <div className="border-b border-line px-6 py-4">
                <p className="text-xs text-smoke">
                  {remaining === 0 ? <span className="text-bone">You&rsquo;ve unlocked complimentary shipping.</span> : <>Add <span className="text-bone">{money(remaining)}</span> for complimentary shipping</>}
                </p>
                <div className="mt-2.5 h-[3px] overflow-hidden rounded-full bg-line">
                  <motion.div className="h-full rounded-full bg-gradient-to-r from-primary to-accent" initial={{ width: 0 }} animate={{ width: `${Math.min(100, (subtotal / freeOver!) * 100)}%` }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }} />
                </div>
              </div>
            )}

            {notice && <p className="border-b border-line bg-accent/10 px-6 py-3 text-xs text-accent" role="status">{notice}</p>}

            <div className="flex-1 overflow-y-auto px-6" data-lenis-prevent>
              {lines.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-6 text-center">
                  <div className="grid size-20 place-items-center rounded-full border border-line"><ShoppingBag className="size-7 text-smoke" strokeWidth={1.2} /></div>
                  <div>
                    <p className="font-display text-3xl">Your bag is empty</p>
                    <p className="mt-2 text-sm text-smoke">Pieces you add will appear here.</p>
                  </div>
                  <Link href="/shop" onClick={close} className="btn btn-primary">Explore the collection</Link>
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  <AnimatePresence initial={false}>
                    {lines.map((l) => (
                      <motion.li
                        key={l.variantId}
                        layout
                        initial={{ opacity: 0, x: 40 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -40, height: 0, paddingTop: 0, paddingBottom: 0 }}
                        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                        className="flex gap-4 overflow-hidden py-5"
                        data-testid="cart-line"
                      >
                        <Link href={`/product/${l.slug}`} onClick={close} className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-xl bg-panel">
                          {l.image && <Image src={l.image} alt={l.name} fill sizes="96px" className="object-cover" />}
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <Link href={`/product/${l.slug}`} onClick={close} className="block truncate font-medium hover:text-primary">{l.name}</Link>
                              <p className="mt-1 text-xs text-smoke">{l.color} · {l.size}</p>
                            </div>
                            <p className="font-mono text-sm tabular-nums">{money(l.price * l.quantity)}</p>
                          </div>
                          <div className="mt-auto flex items-center justify-between pt-3">
                            <QuantityStepper size="sm" value={l.quantity} max={Math.min(MAX_PER_LINE, l.maxQuantity)} onChange={(n) => setQuantity(l.variantId, n)} />
                            <button onClick={() => remove(l.variantId)} className="link-underline text-xs text-smoke hover:text-bone">Remove</button>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {lines.length > 0 && (
              <div className="space-y-4 border-t border-line px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5">
                <div className="flex items-baseline justify-between">
                  <span className="eyebrow">Subtotal</span>
                  <span className="font-display text-3xl tabular-nums" data-testid="cart-subtotal">{money(subtotal)}</span>
                </div>
                <p className="text-xs text-smoke">
                  {settings.taxIncluded ? "Taxes included." : "Taxes calculated at checkout."} Shipping calculated at checkout.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Link href="/cart" onClick={close} className="btn btn-ghost">View bag</Link>
                  <Link href="/checkout" onClick={close} className="btn btn-primary" data-testid="drawer-checkout">
                    Checkout <ArrowRight className="size-4" />
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
