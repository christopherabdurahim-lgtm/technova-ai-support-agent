"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { minPrice, useCatalog, useI18n } from "./providers";
import { useShop } from "@/store/shop";
import { IconArrow, IconClose, IconSearch } from "./icons";
import { useScrollLock } from "./smooth-scroll";
import type { Brand, Product } from "@/lib/types";

export function searchProducts(products: Product[], brandOf: (p: Product) => Brand | undefined, q: string) {
  const terms = q.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/\s+/).filter(Boolean);
  if (!terms.length) return products;
  const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return products
    .map((p) => {
      const name = norm(p.name), brand = norm(brandOf(p)?.name ?? "");
      const notes = norm([...p.notes.top, ...p.notes.heart, ...p.notes.base, ...p.families].join(" "));
      let score = 0;
      for (const t of terms) {
        if (name.includes(t)) score += 5;
        else if (brand.includes(t)) score += 4;
        else if (notes.includes(t)) score += 2;
        else return { p, score: 0 };
      }
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.p);
}

export function SearchOverlay() {
  const { t, price } = useI18n();
  const { products, brandOf } = useCatalog();
  const open = useShop((s) => s.searchOpen);
  const setOpen = useShop((s) => s.setSearchOpen);
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  useScrollLock(open);

  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 350);
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, setOpen]);

  const results = useMemo(() => (q.trim() ? searchProducts(products, brandOf, q).slice(0, 8) : []), [q, products, brandOf]);
  const suggestions = ["Oud", "Vanilla", "Rose", "Bergamot", "Creed", "Tom Ford"];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] overflow-y-auto bg-ink/95 backdrop-blur-xl"
          data-lenis-prevent
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          role="dialog"
          aria-modal="true"
          aria-label={t.nav.search}
        >
          <div className="mx-auto max-w-5xl px-6 pt-8 pb-20 md:pt-16">
            <div className="flex justify-end">
              <button onClick={() => setOpen(false)} aria-label={t.common.close} className="hover:text-gold"><IconClose width={28} height={28} /></button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setOpen(false);
                router.push(`/collection?q=${encodeURIComponent(q)}`);
              }}
              className="mt-8 flex items-center gap-4 border-b border-gold/40 pb-4"
            >
              <IconSearch width={28} height={28} className="text-gold" />
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.shop.search} className="font-display w-full bg-transparent text-3xl outline-none placeholder:text-ivory/25 md:text-5xl" aria-label={t.nav.search} data-testid="search-input" />
            </form>
            {!q && (
              <div className="mt-8 flex flex-wrap gap-3">
                {suggestions.map((s) => (
                  <button key={s} onClick={() => setQ(s)} className="border border-ivory/15 px-4 py-2 text-xs tracking-[0.2em] text-ivory/70 uppercase hover:border-gold hover:text-gold">{s}</button>
                ))}
              </div>
            )}
            <ul className="mt-10 grid gap-2 sm:grid-cols-2">
              {results.map((p, i) => (
                <motion.li key={p.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                  <Link href={`/product/${p.slug}`} onClick={() => setOpen(false)} className="group flex items-center gap-5 p-3 transition-colors hover:bg-ivory/[0.04]">
                    <div className="product-stage relative h-24 w-20 shrink-0" style={{ ["--tint" as string]: p.bottle.liquid }}>
                      <Image src={p.images[0]} alt="" fill sizes="80px" className="object-contain" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="eyebrow !text-[9px]">{brandOf(p)?.name}</p>
                      <p className="font-display truncate text-2xl group-hover:text-gold">{p.name}</p>
                      <p className="text-xs text-ivory/50">{t.product.from} {price(minPrice(p))}</p>
                    </div>
                    <IconArrow className="text-ivory/30 transition-transform group-hover:translate-x-1 group-hover:text-gold" />
                  </Link>
                </motion.li>
              ))}
            </ul>
            {q && results.length === 0 && <p className="font-display mt-10 text-2xl text-ivory/50">{t.shop.noResults}</p>}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
