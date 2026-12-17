"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, ShoppingBag, Star, Truck, RotateCcw, ShieldCheck } from "lucide-react";
import { useCart } from "@/stores/cart";
import { useUI } from "@/stores/ui";
import { useMoney, useSettings } from "@/components/providers/settings-provider";
import { WishlistButton } from "./wishlist-button";
import { QuantityStepper } from "@/components/ui/quantity";
import { Magnetic } from "@/components/motion/magnetic";
import { cn } from "@/lib/utils";

type Variant = { id: string; size: string; color: string; stock: number; sku: string };
type P = {
  id: string; slug: string; name: string; subtitle: string; price: number; compareAtPrice: number | null;
  image: string; colors: { name: string; hex: string }[]; sizes: string[]; variants: Variant[];
  rating: number; reviewCount: number; categoryName: string | null; categorySlug: string | null;
};

export function PurchasePanel({ product: p }: { product: P }) {
  const money = useMoney();
  const settings = useSettings();
  const add = useCart((s) => s.add);
  const inCart = useCart((s) => s.lines);
  const { setCartOpen } = useUI();
  const [color, setColor] = useState(p.colors.find((c) => p.variants.some((v) => v.color === c.name && v.stock > 0))?.name ?? p.colors[0]?.name);
  const [size, setSize] = useState<string | null>(p.sizes.length === 1 ? p.sizes[0] : null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const cta = useRef<HTMLDivElement>(null);
  const [showSticky, setShowSticky] = useState(false);

  const variant = useMemo(() => p.variants.find((v) => v.color === color && v.size === size) ?? null, [p.variants, color, size]);
  const stockFor = (s: string) => p.variants.find((v) => v.color === color && v.size === s)?.stock ?? 0;
  const totalStock = p.variants.reduce((a, v) => a + v.stock, 0);
  const alreadyInCart = variant ? inCart.find((l) => l.variantId === variant.id)?.quantity ?? 0 : 0;
  const maxQty = variant ? Math.max(0, Math.min(10, variant.stock) - alreadyInCart) : 10;
  const onSale = p.compareAtPrice !== null && p.compareAtPrice > p.price;

  useEffect(() => { setQty(1); setError(null); }, [size, color]);
  useEffect(() => {
    if (!cta.current) return;
    const io = new IntersectionObserver(([e]) => setShowSticky(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(cta.current);
    return () => io.disconnect();
  }, []);

  const handleAdd = async () => {
    if (!size) { setError("Please select a size"); document.getElementById("size-picker")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    if (!variant || variant.stock <= 0) { setError("This size is sold out"); return; }
    if (maxQty <= 0) { setError(`All ${variant.stock} available are already in your bag`); return; }
    setAdding(true);
    await new Promise((r) => setTimeout(r, 350));
    add({ variantId: variant.id, productId: p.id, slug: p.slug, name: p.name, image: p.image, size: variant.size, color: variant.color, price: p.price, maxQuantity: variant.stock }, Math.min(qty, maxQty));
    setAdding(false);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
    // The bag drawer slides in as the confirmation (a toast would cover its checkout button on mobile).
    setCartOpen(true);
  };

  const status = !size ? null : !variant || variant.stock <= 0 ? { tone: "out", text: "Sold out in this size" } : variant.stock <= 3 ? { tone: "low", text: `Only ${variant.stock} left — order soon` } : { tone: "in", text: "In stock, ready to ship" };
  const fastest = settings.shippingMethods.find((m) => m.id === "express") ?? settings.shippingMethods[0];

  return (
    <div>
      <nav aria-label="Breadcrumb" className="eyebrow flex flex-wrap items-center gap-2 !text-[0.6rem]">
        <Link href="/shop" className="hover:text-bone">Shop</Link>
        {p.categorySlug && (<><span>/</span><Link href={`/shop?category=${p.categorySlug}`} className="hover:text-bone">{p.categoryName}</Link></>)}
      </nav>
      <h1 className="display mt-5 text-5xl md:text-6xl xl:text-7xl">{p.name}</h1>
      <p className="mt-3 text-smoke">{p.subtitle}</p>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
        <p className="font-mono text-2xl tabular-nums" data-testid="pdp-price">
          <span className={onSale ? "text-accent" : ""}>{money(p.price)}</span>
          {onSale && <span className="ml-3 text-base text-mist line-through">{money(p.compareAtPrice!)}</span>}
        </p>
        {p.reviewCount > 0 && (
          <a href="#reviews" className="flex items-center gap-1.5 text-sm text-smoke hover:text-bone">
            <span className="flex">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={cn("size-3.5", i <= Math.round(p.rating) ? "fill-bone text-bone" : "text-mist")} />)}</span>
            {p.rating.toFixed(1)} · {p.reviewCount} reviews
          </a>
        )}
      </div>
      <p className="mt-1 text-xs text-mist">{settings.taxIncluded ? `Price includes ${settings.taxRate}% VAT.` : "Taxes calculated at checkout."}</p>

      {/* colour */}
      <fieldset className="mt-9">
        <legend className="label">Colour — <span className="normal-case tracking-normal text-bone">{color}</span></legend>
        <div className="flex flex-wrap gap-3">
          {p.colors.map((c) => {
            const any = p.variants.some((v) => v.color === c.name && v.stock > 0);
            return (
              <button key={c.name} type="button" onClick={() => setColor(c.name)} aria-pressed={color === c.name} aria-label={`${c.name}${any ? "" : " (sold out)"}`} title={c.name}
                className={cn("relative size-10 rounded-full ring-1 ring-bone/20 ring-offset-[3px] ring-offset-ink transition", color === c.name && "ring-2 ring-bone", !any && "opacity-40")} style={{ background: c.hex }}>
                {!any && <span className="absolute inset-0 m-auto h-px w-full rotate-45 bg-bone/80" />}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* size */}
      <fieldset className="mt-8" id="size-picker">
        <div className="flex items-center justify-between">
          <legend className="label">Size {size && <>— <span className="normal-case tracking-normal text-bone">{size}</span></>}</legend>
          {p.sizes.length > 1 && <Link href="/contact?subject=Sizing" className="link-underline mb-2 text-xs text-smoke">Size advice</Link>}
        </div>
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
          {p.sizes.map((s) => {
            const stock = stockFor(s);
            return (
              <button key={s} type="button" disabled={stock <= 0} onClick={() => setSize(s)} aria-pressed={size === s} data-testid={`size-${s}`}
                className={cn("relative h-12 rounded-xl border text-sm transition", size === s ? "border-bone bg-bone text-ink" : "border-line hover:border-bone/60", stock <= 0 && "cursor-not-allowed text-mist line-through", p.sizes.length === 1 && "col-span-3")}>
                {s}
                {stock > 0 && stock <= 3 && size !== s && <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-accent" title="Low stock" />}
              </button>
            );
          })}
        </div>
        <AnimatePresence mode="wait">
          {(error || status) && (
            <motion.p key={error ?? status?.text} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role={error ? "alert" : "status"}
              className={cn("mt-3 flex items-center gap-2 text-sm", error || status?.tone === "out" ? "text-red-300" : status?.tone === "low" ? "text-accent" : "text-emerald-300")}>
              <span className="size-1.5 rounded-full bg-current" />{error ?? status?.text}
            </motion.p>
          )}
        </AnimatePresence>
      </fieldset>

      {/* add */}
      <div ref={cta} className="mt-8 flex items-center gap-3">
        {totalStock > 0 && <QuantityStepper value={qty} max={Math.max(1, maxQty)} onChange={(n) => setQty(Math.max(1, n))} />}
        <Magnetic strength={0.15} className="flex-1">
          <button onClick={handleAdd} disabled={totalStock <= 0 || adding} className="btn btn-primary h-14 w-full" data-testid="add-to-bag">
            {totalStock <= 0 ? "Sold out" : adding ? <Loader2 className="size-4 animate-spin" /> : added ? <><Check className="size-4" /> Added</> : <><ShoppingBag className="size-4" /> Add to bag</>}
          </button>
        </Magnetic>
        <WishlistButton productId={p.id} name={p.name} size="lg" className="size-14" />
      </div>
      {totalStock <= 0 && (
        <p className="mt-3 text-sm text-smoke">This piece is sold out. <Link href={`/contact?subject=${encodeURIComponent(`Restock: ${p.name}`)}`} className="link-underline text-bone">Ask our concierge about a restock</Link>.</p>
      )}

      <ul className="mt-8 grid gap-3 rounded-2xl border border-line p-5 text-sm">
        <li className="flex items-start gap-3"><Truck className="mt-0.5 size-4 shrink-0 text-primary" /><span>{fastest ? `${fastest.label}: ${fastest.description}.` : "Tracked delivery."} {settings.shippingMethods.find((m) => m.freeOver)?.freeOver ? `Free standard shipping over ${money(settings.shippingMethods.find((m) => m.freeOver)!.freeOver!)}.` : ""}</span></li>
        <li className="flex items-start gap-3"><RotateCcw className="mt-0.5 size-4 shrink-0 text-primary" /><span>Free returns within 30 days.</span></li>
        <li className="flex items-start gap-3"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" /><span>Secure checkout. Complimentary lifetime repairs.</span></li>
      </ul>

      {/* mobile sticky bar */}
      <AnimatePresence>
        {showSticky && totalStock > 0 && (
          <motion.div initial={{ y: "110%" }} animate={{ y: 0 }} exit={{ y: "110%" }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="glass-strong fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 !border-x-0 !border-b-0 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
            <div className="min-w-0 flex-1 pl-1">
              <p className="truncate text-sm font-medium">{p.name}</p>
              <p className="font-mono text-xs text-smoke">{money(p.price)}{size ? ` · ${size}` : ""}</p>
            </div>
            <button onClick={handleAdd} className="btn btn-primary btn-sm h-12">{size ? "Add to bag" : "Select size"}</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
