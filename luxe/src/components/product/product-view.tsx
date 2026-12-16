"use client";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useCatalog, useI18n, useToast } from "../providers";
import { useHydrated, useShop } from "@/store/shop";
import { useRenderTier } from "@/three/useWebGL";
import { ProductCard } from "../product-card";
import { QtyStepper } from "../cart-drawer";
import { FragrancePyramid, Meter } from "./pyramid";
import { Reviews } from "./reviews";
import { Reveal, SectionHeading } from "../motion";
import { IconBag, IconCompare, IconCube, IconHeart } from "../icons";
import { cn } from "@/lib/format";
import type { Product, Review } from "@/lib/types";

const ProductViewer = dynamic(() => import("@/three/ProductViewer"), { ssr: false, loading: () => <div className="absolute inset-0 animate-pulse bg-ivory/[0.02]" /> });

export function ProductView({ product: p, reviews, related }: { product: Product; reviews: Review[]; related: Product[] }) {
  const { t, tx, price, fmt } = useI18n();
  const { brandOf, products, byId } = useCatalog();
  const toast = useToast();
  const hydrated = useHydrated();
  const tier = useRenderTier();
  const brand = brandOf(p);
  const [ml, setMl] = useState(p.variants[Math.min(1, p.variants.length - 1)].ml);
  const [qty, setQty] = useState(1);
  const [img, setImg] = useState(0);
  const [mode, setMode] = useState<"photo" | "3d">("photo");
  const variant = p.variants.find((v) => v.ml === ml)!;
  const add = useShop((s) => s.addToCart);
  const wish = useShop((s) => s.wishlist.includes(p.id));
  const cmp = useShop((s) => s.compare.includes(p.id));
  const toggleWish = useShop((s) => s.toggleWishlist);
  const toggleCmp = useShop((s) => s.toggleCompare);
  const pushRecent = useShop((s) => s.pushRecent);
  const recentIds = useShop((s) => s.recent);
  const label = `Nº ${String(products.findIndex((x) => x.id === p.id) + 1).padStart(2, "0")}`;

  useEffect(() => {
    pushRecent(p.id);
  }, [p.id, pushRecent]);
  const recent = useMemo(() => (hydrated ? recentIds.filter((id) => id !== p.id).map(byId).filter(Boolean).slice(0, 4) : []) as Product[], [hydrated, recentIds, p.id, byId]);

  return (
    <article>
      <div className="mx-auto grid max-w-[1600px] gap-10 px-6 pt-28 pb-20 md:px-10 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:pt-36">
        {/* Visual */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="product-stage relative aspect-[4/5] overflow-hidden" style={{ ["--tint" as string]: p.bottle.liquid }}>
            <AnimatePresence mode="wait">
              {mode === "photo" ? (
                <motion.div key={`img${img}`} className="absolute inset-0" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
                  <Image src={p.images[img]} alt={`${brand?.name} ${p.name} — ${t.demo.render}`} fill priority sizes="(max-width: 1024px) 100vw, 55vw" className="object-contain p-[5%]" />
                </motion.div>
              ) : (
                <motion.div key="3d" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <ProductViewer style={p.bottle} quality={tier === "high" ? "high" : "low"} label={label} />
                  <p className="label pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 text-ivory/40">{t.product.dragHint}</p>
                </motion.div>
              )}
            </AnimatePresence>
            <p className="absolute top-4 left-4 text-[9px] tracking-[0.2em] text-ivory/30 uppercase">{t.demo.render}</p>
          </div>
          <div className="mt-3 flex gap-3">
            {p.images.map((src, i) => (
              <button key={src} onClick={() => { setMode("photo"); setImg(i); }} aria-label={`${t.product.photos} ${i + 1}`} className={cn("product-stage relative h-20 w-16 border transition-colors", mode === "photo" && img === i ? "border-gold" : "border-transparent opacity-60 hover:opacity-100")} style={{ ["--tint" as string]: p.bottle.liquid }}>
                <Image src={src} alt="" fill sizes="64px" className="object-contain p-1" />
              </button>
            ))}
            {tier && tier !== "none" && (
              <button onClick={() => setMode("3d")} className={cn("flex h-20 flex-1 items-center justify-center gap-2 border text-[11px] tracking-[0.2em] uppercase transition-colors sm:flex-none sm:px-6", mode === "3d" ? "border-gold text-gold" : "border-ivory/15 text-ivory/60 hover:text-ivory")} data-testid="view-3d">
                <IconCube /> {t.product.view3d}
              </button>
            )}
          </div>
        </div>

        {/* Purchase panel */}
        <div className="lg:pt-6">
          <nav className="mb-8 text-[11px] tracking-[0.18em] text-ivory/40 uppercase" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-gold">{t.common.home}</Link> / <Link href="/collection" className="hover:text-gold">{t.nav.collection}</Link> / <Link href={`/collection?brand=${brand?.slug}`} className="hover:text-gold">{brand?.name}</Link>
          </nav>
          <Reveal y={20}><Link href={`/collection?brand=${brand?.slug}`} className="eyebrow hover:text-ivory">{brand?.name}</Link></Reveal>
          <Reveal y={30} delay={0.05}><h1 className="font-display mt-3 text-[clamp(2.8rem,5.5vw,5.2rem)] leading-[0.95]">{p.name}</h1></Reveal>
          <Reveal y={20} delay={0.1}>
            <p className="mt-4 text-[12px] tracking-[0.18em] text-ivory/50 uppercase">
              {p.concentration} · {p.families.map((f) => t.family[f]).join(" · ")} · {t.gender[p.gender]}
            </p>
            <p className="mt-8 max-w-xl text-[17px] leading-relaxed text-ivory/75">{tx(p.description)}</p>
          </Reveal>

          <Reveal y={20} delay={0.15} className="mt-10 border-t border-ivory/10 pt-8">
            <p className="label mb-4 text-ivory/60">{t.product.volume}</p>
            <div className="flex flex-wrap gap-3" role="radiogroup" aria-label={t.product.volume}>
              {p.variants.map((v) => (
                <button key={v.ml} role="radio" aria-checked={v.ml === ml} onClick={() => { setMl(v.ml); setQty(1); }} className={cn("min-w-24 border px-5 py-3 text-left transition-all", v.ml === ml ? "border-gold bg-gold/[0.07]" : "border-ivory/15 hover:border-ivory/40")} data-testid={`size-${v.ml}`}>
                  <span className="block text-sm">{v.ml} {t.common.ml}</span>
                  <span className="block text-[11px] text-ivory/50 tabular-nums">{price(v.price)}</span>
                </button>
              ))}
            </div>
            <div className="mt-8 flex items-end justify-between gap-4">
              <div>
                <p className="font-display text-4xl tabular-nums" data-testid="pdp-price">{price(variant.price * qty)}</p>
                <p className="mt-1 text-[10px] tracking-[0.18em] text-ivory/35 uppercase">
                  {p.demoPrice && t.demo.price + " · "}
                  {variant.stock === 0 ? t.product.outOfStock : variant.stock <= 3 ? fmt(t.product.lowStock, { n: variant.stock }) : t.product.inStock}
                </p>
              </div>
              <QtyStepper value={qty} onChange={setQty} max={variant.stock} />
            </div>
            <div className="mt-6 flex gap-3">
              <button onClick={() => { add(p.id, ml, qty); toast(t.product.added); }} disabled={variant.stock === 0} className="btn btn-gold flex-1" data-testid="add-to-bag">
                <IconBag width={16} /> {variant.stock === 0 ? t.product.outOfStock : t.product.addToBag}
              </button>
              <button onClick={() => { toggleWish(p.id); toast(wish ? t.product.wishlist : t.product.inWishlist); }} aria-pressed={hydrated && wish} aria-label={t.product.wishlist} className={cn("grid h-[52px] w-[52px] place-items-center border transition-colors", hydrated && wish ? "border-gold text-gold" : "border-ivory/25 hover:border-ivory")} data-testid="pdp-wishlist">
                <IconHeart filled={hydrated && wish} />
              </button>
              <button onClick={() => { toggleCmp(p.id); toast(cmp ? t.product.compare : t.product.inCompare); }} aria-pressed={hydrated && cmp} aria-label={t.product.compare} className={cn("grid h-[52px] w-[52px] place-items-center border transition-colors", hydrated && cmp ? "border-gold text-gold" : "border-ivory/25 hover:border-ivory")}>
                <IconCompare />
              </button>
            </div>
          </Reveal>

          <Reveal y={20} delay={0.2} className="mt-10 grid gap-6 border-t border-ivory/10 pt-8 sm:grid-cols-2">
            <Meter label={t.product.longevity} value={p.longevity} />
            <Meter label={t.product.sillage} value={p.sillage} />
            <div className="sm:col-span-2">
              <p className="label mb-3 text-ivory/60">{t.product.occasions}</p>
              <div className="flex flex-wrap gap-2">
                {p.occasions.map((o) => <span key={o} className="border border-gold/30 px-3 py-1.5 text-[11px] tracking-[0.15em] text-gold-light uppercase">{t.occasion[o]}</span>)}
              </div>
              <p className="mt-4 text-[11px] text-ivory/35">{t.product.guideNote}</p>
            </div>
          </Reveal>
        </div>
      </div>

      {/* Pyramid */}
      <section className="border-y border-gold/10 bg-gradient-to-b from-coal to-ink py-24 md:py-36">
        <div className="mx-auto max-w-[1300px] px-6 md:px-10">
          <SectionHeading eyebrow={`${brand?.name} · ${p.name}`} title={t.product.notes} className="mb-16" />
          <FragrancePyramid product={p} />
        </div>
      </section>

      {/* House */}
      {brand && (
        <section className="mx-auto grid max-w-[1600px] gap-10 px-6 py-24 md:grid-cols-[1fr_2fr] md:px-10 md:py-32">
          <Reveal><p className="eyebrow">{t.product.about}</p><p className="font-display mt-4 text-5xl">{brand.name}</p><p className="mt-2 text-xs tracking-[0.2em] text-ivory/40 uppercase">{brand.country}</p></Reveal>
          <Reveal delay={0.1}><p className="font-display text-[clamp(1.6rem,3vw,2.6rem)] leading-snug text-ivory/80 italic">“{tx(brand.description)}”</p></Reveal>
        </section>
      )}

      <Reviews productId={p.id} reviews={reviews} />

      {related.length > 0 && (
        <section className="mx-auto max-w-[1600px] px-6 py-24 md:px-10">
          <SectionHeading eyebrow={brand?.name ?? ""} title={t.product.related} className="mb-12" />
          <div className="grid grid-cols-2 gap-x-3 gap-y-12 md:gap-x-5 lg:grid-cols-4">{related.map((r, i) => <ProductCard key={r.id} product={r} index={i} />)}</div>
        </section>
      )}
      {recent.length > 0 && (
        <section className="mx-auto max-w-[1600px] px-6 pb-28 md:px-10">
          <SectionHeading eyebrow="LUXÉ" title={t.product.recent} className="mb-12" />
          <div className="grid grid-cols-2 gap-x-3 gap-y-12 md:gap-x-5 lg:grid-cols-4">{recent.map((r, i) => <ProductCard key={r.id} product={r} index={i} />)}</div>
        </section>
      )}
    </article>
  );
}
