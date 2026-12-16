"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { motion } from "framer-motion";
import { minPrice, useCatalog, useI18n, useToast } from "./providers";
import { useHydrated, useShop } from "@/store/shop";
import { IconBag, IconCompare, IconHeart } from "./icons";
import { cn } from "@/lib/format";
import type { Product } from "@/lib/types";

export function ProductCard({ product: p, index = 0, priority = false }: { product: Product; index?: number; priority?: boolean }) {
  const { t, price, fmt } = useI18n();
  const { brandOf } = useCatalog();
  const toast = useToast();
  const hydrated = useHydrated();
  const wish = useShop((s) => s.wishlist.includes(p.id));
  const cmp = useShop((s) => s.compare.includes(p.id));
  const toggleWish = useShop((s) => s.toggleWishlist);
  const toggleCmp = useShop((s) => s.toggleCompare);
  const add = useShop((s) => s.addToCart);
  const [ml, setMl] = useState(p.variants[Math.min(1, p.variants.length - 1)].ml);
  const variant = p.variants.find((v) => v.ml === ml)!;
  const brand = brandOf(p)?.name ?? "";
  const low = variant.stock > 0 && variant.stock <= 3;

  return (
    <motion.article
      className="group relative flex flex-col"
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-5% 0px" }}
      transition={{ duration: 1.1, delay: (index % 4) * 0.08, ease: [0.22, 1, 0.36, 1] }}
      data-testid="product-card"
    >
      <div className="product-stage relative aspect-[4/5] overflow-hidden" style={{ ["--tint" as string]: p.bottle.liquid }}>
        <motion.div
          className="absolute inset-0"
          initial={{ clipPath: "inset(100% 0 0 0)" }}
          whileInView={{ clipPath: "inset(0% 0 0 0)" }}
          viewport={{ once: true }}
          transition={{ duration: 1.4, delay: 0.1 + (index % 4) * 0.08, ease: [0.76, 0, 0.24, 1] }}
        >
          <Link href={`/product/${p.slug}`} aria-label={`${brand} ${p.name}`} className="absolute inset-0">
            <Image src={p.images[0]} alt={`${brand} ${p.name} — ${t.demo.render}`} fill priority={priority} sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="object-contain p-[6%] transition-all duration-[1.2s] ease-[var(--ease-luxe)] group-hover:scale-[1.06] group-hover:opacity-0" />
            <Image src={p.images[1] ?? p.images[0]} alt="" fill sizes="(max-width: 640px) 50vw, 25vw" className="scale-[1.06] object-contain p-[6%] opacity-0 transition-all duration-[1.2s] ease-[var(--ease-luxe)] group-hover:scale-100 group-hover:opacity-100" />
          </Link>
        </motion.div>

        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {p.collections.includes("new") && <span className="bg-ivory px-2 py-1 text-[9px] tracking-[0.2em] text-ink uppercase">New</span>}
          {p.collections.includes("exclusive") && <span className="border border-gold/60 px-2 py-1 text-[9px] tracking-[0.2em] text-gold uppercase">Exclusive</span>}
        </div>
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <button
            onClick={() => { toggleWish(p.id); toast(wish ? t.product.wishlist : t.product.inWishlist); }}
            aria-pressed={hydrated && wish}
            aria-label={t.product.wishlist}
            className={cn("grid h-9 w-9 place-items-center rounded-full bg-ink/40 backdrop-blur transition-colors hover:text-gold", hydrated && wish && "text-gold")}
          >
            <IconHeart filled={hydrated && wish} width={17} height={17} />
          </button>
          <button
            onClick={() => { toggleCmp(p.id); toast(cmp ? t.product.compare : t.product.inCompare); }}
            aria-pressed={hydrated && cmp}
            aria-label={t.product.compare}
            className={cn("grid h-9 w-9 place-items-center rounded-full bg-ink/40 opacity-100 backdrop-blur transition-all hover:text-gold md:opacity-0 md:group-hover:opacity-100", hydrated && cmp && "text-gold md:opacity-100")}
          >
            <IconCompare width={16} height={16} />
          </button>
        </div>

        {/* Touch screens: compact quick-add so the bottle stays visible; sizes are chosen on the product page */}
        <button
          onClick={() => { add(p.id, ml); toast(t.product.added); }}
          disabled={variant.stock === 0}
          aria-label={`${variant.stock === 0 ? t.product.outOfStock : t.product.addToBag} · ${variant.ml} ${t.common.ml}`}
          className="absolute right-3 bottom-3 grid h-10 w-10 place-items-center rounded-full bg-gold text-ink shadow-lg transition-opacity disabled:opacity-40 md:hidden"
          data-testid="quick-add-mobile"
        >
          <IconBag width={17} height={17} />
        </button>

        {/* Hover detail panel (desktop) */}
        <div className="absolute inset-x-0 bottom-0 hidden translate-y-full bg-gradient-to-t from-ink via-ink/85 to-transparent p-4 pt-14 transition-transform duration-700 ease-[var(--ease-luxe)] group-hover:translate-y-0 group-focus-within:translate-y-0 md:block">
          <p className="mb-3 text-[11px] leading-relaxed text-ivory/70">{[...p.notes.top.slice(0, 2), ...p.notes.heart.slice(0, 1), ...p.notes.base.slice(0, 2)].join(" · ")}</p>
          <div className="mb-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label={t.product.volume}>
            {p.variants.map((v) => (
              <button key={v.ml} role="radio" aria-checked={v.ml === ml} onClick={() => setMl(v.ml)} className={cn("border px-2 py-1 text-[10px] tracking-wider transition-colors", v.ml === ml ? "border-gold text-gold" : "border-ivory/20 text-ivory/60 hover:border-ivory/50")}>
                {v.ml} {t.common.ml}
              </button>
            ))}
          </div>
          <button
            onClick={() => { add(p.id, ml); toast(t.product.added); }}
            disabled={variant.stock === 0}
            className="btn btn-gold h-10 w-full !px-3 !text-[10px]"
            data-testid="quick-add"
          >
            <IconBag width={15} height={15} /> {variant.stock === 0 ? t.product.outOfStock : t.product.addToBag}
          </button>
        </div>
      </div>

      <Link href={`/product/${p.slug}`} className="mt-4 block">
        <p className="eyebrow !text-[10px] !tracking-[0.3em]">{brand}</p>
        <h3 className="font-display mt-1 text-[1.55rem] leading-tight transition-colors group-hover:text-gold-light">{p.name}</h3>
        <p className="mt-1 text-[11px] tracking-[0.12em] text-ivory/45 uppercase">
          {p.concentration} · {t.family[p.families[0]]} · {t.gender[p.gender]}
        </p>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-[15px] tabular-nums">{price(variant.price)}</span>
          <span className="text-[11px] text-ivory/45">/ {variant.ml} {t.common.ml}</span>
        </div>
        <p className="mt-1 text-[9px] tracking-[0.18em] text-ivory/30 uppercase">{p.demoPrice ? t.demo.price : ""}{low ? ` · ${fmt(t.product.lowStock, { n: variant.stock })}` : ""}</p>
      </Link>
    </motion.article>
  );
}

export { minPrice };
