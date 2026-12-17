"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Plus, Star } from "lucide-react";
import type { ProductCard as Card } from "@/lib/catalog-shared";
import { useMoney } from "@/components/providers/settings-provider";
import { WishlistButton } from "./wishlist-button";
import { resolveVariant } from "@/actions/cart";
import { useCart } from "@/stores/cart";
import { useUI } from "@/stores/ui";
import { cn } from "@/lib/utils";

export function ProductCard({ product: p, priority = false, sizes = "(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw" }: { product: Card; priority?: boolean; sizes?: string }) {
  const money = useMoney();
  const add = useCart((s) => s.add);
  const { toast, setCartOpen } = useUI();
  const [quick, setQuick] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const soldOut = p.stock <= 0;
  const onSale = p.compareAtPrice !== null && p.compareAtPrice > p.price;
  const oneSize = p.sizes.length === 1;

  const quickAdd = async (size: string) => {
    setBusy(size);
    try {
      const v = await resolveVariant(p.id, size, p.colors[0]?.name);
      if (!v || v.stock <= 0) {
        toast({ title: "Size unavailable", description: `${p.name} in ${size} is sold out`, tone: "error" });
        return;
      }
      add({ variantId: v.id, productId: p.id, slug: p.slug, name: p.name, image: p.images[0], size: v.size, color: v.color, price: p.price, maxQuantity: v.stock });
      toast({ title: "Added to bag", description: `${p.name} · ${v.size}`, image: p.images[0] });
      setQuick(false);
      setCartOpen(true);
    } finally {
      setBusy(null);
    }
  };

  // Subtle 3D tilt that follows the pointer.
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !frame.current) return;
    const r = frame.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    frame.current.style.transform = `perspective(900px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`;
  };
  const onLeave = () => {
    if (frame.current) frame.current.style.transform = "";
    setQuick(false);
  };

  return (
    <article className="group relative" data-testid="product-card" data-price={p.price}>
      <div
        ref={frame}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="relative aspect-[4/5] overflow-hidden rounded-[1.1rem] bg-panel transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] [transform-style:preserve-3d]"
      >
        <Link href={`/product/${p.slug}`} aria-label={p.name} data-cursor="view" className="absolute inset-0">
          {p.images[0] && (
            <Image src={p.images[0]} alt={p.name} fill priority={priority} sizes={sizes} className={cn("object-cover transition duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]", p.images[1] && "md:group-hover:opacity-0", soldOut && "grayscale-[60%]")} />
          )}
          {p.images[1] && (
            <Image src={p.images[1]} alt="" fill sizes={sizes} className="hidden scale-[1.06] object-cover opacity-0 transition duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-100 group-hover:opacity-100 md:block" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/50 via-transparent to-transparent opacity-60" />
        </Link>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {soldOut && <span className="rounded-full bg-bone px-2.5 py-1 font-mono text-[0.58rem] uppercase tracking-[0.16em] text-ink">Sold out</span>}
          {!soldOut && p.isNew && <span className="rounded-full bg-ink/70 backdrop-blur-md px-2.5 py-1 font-mono text-[0.58rem] uppercase tracking-[0.16em]">New</span>}
          {!soldOut && onSale && <span className="rounded-full bg-accent px-2.5 py-1 font-mono text-[0.58rem] uppercase tracking-[0.16em] text-ink">−{Math.round((1 - p.price / p.compareAtPrice!) * 100)}%</span>}
          {!soldOut && p.stock > 0 && p.stock <= 5 && <span className="rounded-full bg-ink/70 px-2.5 py-1 font-mono text-[0.58rem] uppercase tracking-[0.16em] text-accent backdrop-blur-md">Low stock</span>}
        </div>
        <WishlistButton productId={p.id} name={p.name} className="absolute right-3 top-3" />

        {!soldOut && (
          <>
            <button
              type="button"
              onClick={() => (oneSize ? quickAdd(p.sizes[0]) : setQuick((v) => !v))}
              aria-label={oneSize ? `Add ${p.name} to bag` : `Quick add ${p.name} — choose size`}
              aria-expanded={oneSize ? undefined : quick}
              className={cn(
                "absolute bottom-3 right-3 z-10 grid size-11 place-items-center rounded-full bg-accent text-ink shadow-lg shadow-accent/30 transition duration-500 hover:scale-110",
                "md:translate-y-3 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:focus-visible:opacity-100",
                quick && "rotate-45",
              )}
              data-testid="quick-add"
            >
              {busy && oneSize ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-5" />}
            </button>
            <AnimatePresence>
              {quick && (
                <motion.div
                  initial={{ y: "100%", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: "100%", opacity: 0 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="glass-strong absolute inset-x-2 bottom-2 z-[5] rounded-xl p-3 pr-16"
                >
                  <p className="eyebrow mb-2 !text-[0.55rem]">Select size</p>
                  <div className="flex flex-wrap gap-1.5">
                    {p.sizes.map((s) => (
                      <button key={s} type="button" onClick={() => quickAdd(s)} disabled={busy !== null} className="grid h-8 min-w-8 place-items-center rounded-full border border-line px-2 text-xs transition hover:border-bone hover:bg-bone hover:text-ink disabled:opacity-50">
                        {busy === s ? <Loader2 className="size-3 animate-spin" /> : s}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-1 px-0.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-[0.95rem] font-medium">
            <Link href={`/product/${p.slug}`} className="hover:text-primary">{p.name}</Link>
          </h3>
          <p className="mt-0.5 truncate text-xs text-smoke">{p.subtitle}</p>
          <div className="mt-2 flex items-center gap-2">
            {p.colors.map((c) => (
              <span key={c.name} title={c.name} className="size-2.5 rounded-full ring-1 ring-bone/20" style={{ background: c.hex }} />
            ))}
            {p.reviewCount > 0 && (
              <span className="ml-1 flex items-center gap-1 text-[0.7rem] text-smoke">
                <Star className="size-3 fill-bone text-bone" /> {p.rating.toFixed(1)}
              </span>
            )}
          </div>
        </div>
        <div className="order-first flex shrink-0 items-baseline gap-2 font-mono text-sm tabular-nums sm:order-none sm:block sm:text-right">
          <p className={onSale ? "text-accent" : ""}>{money(p.price)}</p>
          {onSale && <p className="text-xs text-mist line-through">{money(p.compareAtPrice!)}</p>}
        </div>
      </div>
    </article>
  );
}
