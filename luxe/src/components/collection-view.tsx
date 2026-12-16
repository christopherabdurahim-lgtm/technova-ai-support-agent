"use client";
import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { minPrice, useCatalog, useI18n } from "./providers";
import { ProductCard } from "./product-card";
import { searchProducts } from "./search-overlay";
import { IconClose, IconFilter, IconSearch } from "./icons";
import { useScrollLock } from "./smooth-scroll";
import { SplitText } from "./motion";
import { cn } from "@/lib/format";
import type { Family, Product } from "@/lib/types";

const FAMILIES: Family[] = ["fresh", "woody", "floral", "spicy", "sweet", "oriental"];

export function CollectionView() {
  const { t, tx, fmt, price } = useI18n();
  const { products, brands, brandOf, categories } = useCatalog();
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);
  useScrollLock(drawer);

  const get = (k: string) => sp.get(k) ?? "";
  const list = (k: string) => (sp.get(k) ?? "").split(",").filter(Boolean);
  const q = get("q");
  const sort = get("sort") || "featured";
  const priceBounds = useMemo(() => {
    const all = products.map(minPrice);
    return [Math.min(...all), Math.max(...all)];
  }, [products]);

  const update = (patch: Record<string, string | string[] | null>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      const val = Array.isArray(v) ? v.join(",") : v;
      if (val) next.set(k, val);
      else next.delete(k);
    }
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };
  const toggle = (k: string, v: string) => {
    const cur = list(k);
    update({ [k]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] });
  };

  const filtered = useMemo(() => {
    let r: Product[] = q ? searchProducts(products, brandOf, q) : [...products];
    const g = list("gender"), seg = list("segment"), col = list("collection"), br = list("brand"), fam = list("family");
    const min = Number(get("min")) || 0, max = Number(get("max")) || Infinity;
    r = r.filter(
      (p) =>
        (!g.length || g.includes(p.gender)) &&
        (!seg.length || seg.includes(p.segment)) &&
        (!col.length || col.some((c) => p.collections.includes(c))) &&
        (!br.length || br.includes(brandOf(p)?.slug ?? "")) &&
        (!fam.length || fam.some((f) => p.families.includes(f as Family))) &&
        minPrice(p) >= min &&
        minPrice(p) <= max,
    );
    if (sort === "price-asc") r.sort((a, b) => minPrice(a) - minPrice(b));
    if (sort === "price-desc") r.sort((a, b) => minPrice(b) - minPrice(a));
    if (sort === "new") r.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (sort === "name") r.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "featured" && !q) r.sort((a, b) => Number(b.collections.includes("bestseller")) - Number(a.collections.includes("bestseller")));
    return r;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp, products]);

  const activeCount = ["gender", "segment", "collection", "brand", "family"].reduce((n, k) => n + list(k).length, 0) + (get("min") || get("max") ? 1 : 0);
  const heading = (() => {
    const one = [...list("gender"), ...list("segment"), ...list("collection")];
    if (one.length === 1) return tx(categories.find((c) => c.slug === one[0])?.name ?? { en: t.shop.title, ru: t.shop.title, uz: t.shop.title });
    if (list("brand").length === 1) return brands.find((b) => b.slug === list("brand")[0])?.name ?? t.shop.title;
    return t.shop.title;
  })();

  const Chip = ({ k, v, label }: { k: string; v: string; label: string }) => {
    const on = list(k).includes(v);
    return (
      <button onClick={() => toggle(k, v)} aria-pressed={on} className={cn("border px-3 py-1.5 text-[11px] tracking-[0.12em] uppercase transition-colors", on ? "border-gold bg-gold/10 text-gold" : "border-ivory/15 text-ivory/65 hover:border-ivory/45")}>
        {label}
      </button>
    );
  };

  const Filters = (
    <div className="space-y-9">
      <fieldset>
        <legend className="eyebrow mb-4">{t.shop.category}</legend>
        <div className="flex flex-wrap gap-2">
          {categories.filter((c) => c.kind === "collection").map((c) => <Chip key={c.slug} k="collection" v={c.slug} label={tx(c.name)} />)}
        </div>
      </fieldset>
      <fieldset>
        <legend className="eyebrow mb-4">{t.shop.gender}</legend>
        <div className="flex flex-wrap gap-2">
          {(["women", "men", "unisex"] as const).map((g) => <Chip key={g} k="gender" v={g} label={t.gender[g]} />)}
          {(["niche", "designer", "arabic"] as const).map((g) => <Chip key={g} k="segment" v={g} label={t.segment[g]} />)}
        </div>
      </fieldset>
      <fieldset>
        <legend className="eyebrow mb-4">{t.shop.family}</legend>
        <div className="flex flex-wrap gap-2">{FAMILIES.map((f) => <Chip key={f} k="family" v={f} label={t.family[f]} />)}</div>
      </fieldset>
      <fieldset>
        <legend className="eyebrow mb-4">{t.shop.brand}</legend>
        <div className="grid grid-cols-1 gap-2.5">
          {brands.map((b) => (
            <label key={b.id} className="flex cursor-pointer items-center gap-3 text-sm text-ivory/75 hover:text-ivory">
              <input type="checkbox" checked={list("brand").includes(b.slug)} onChange={() => toggle("brand", b.slug)} className="h-3.5 w-3.5 accent-[#c8a86b]" />
              {b.name}
              <span className="ml-auto text-[11px] text-ivory/30">{products.filter((p) => p.brandId === b.id).length}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="eyebrow mb-4">{t.shop.price}</legend>
        <div className="flex items-center gap-3">
          <input type="number" inputMode="numeric" placeholder={`${t.shop.min} ${priceBounds[0]}`} defaultValue={get("min")} key={"min" + get("min")} onBlur={(e) => update({ min: e.target.value || null })} className="field-box" aria-label={t.shop.min} min={0} step={50000} />
          <span className="text-ivory/30">—</span>
          <input type="number" inputMode="numeric" placeholder={`${t.shop.max} ${priceBounds[1]}`} defaultValue={get("max")} key={"max" + get("max")} onBlur={(e) => update({ max: e.target.value || null })} className="field-box" aria-label={t.shop.max} min={0} step={50000} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {[[0, 2000000], [2000000, 3500000], [3500000, 0]].map(([a, b]) => (
            <button key={a} onClick={() => update({ min: a ? String(a) : null, max: b ? String(b) : null })} className="text-[11px] text-ivory/50 underline-offset-4 hover:text-gold hover:underline">
              {a ? price(a) : "0"} – {b ? price(b) : "∞"}
            </button>
          ))}
        </div>
      </fieldset>
      {activeCount > 0 && <button onClick={() => router.replace(pathname, { scroll: false })} className="label text-gold hover:text-ivory">{t.shop.clear} ({activeCount})</button>}
    </div>
  );

  return (
    <div className="mx-auto max-w-[1600px] px-6 pt-36 pb-28 md:px-10 md:pt-44">
      <div className="mb-12 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow mb-4">LUXÉ · {fmt(t.shop.results, { n: filtered.length })}</p>
          <SplitText as="h1" key={heading} text={heading} immediate className="font-display text-[clamp(3rem,8vw,7rem)] leading-[0.9]" />
        </div>
        <div className="flex w-full items-center gap-4 md:w-auto">
          <label className="flex flex-1 items-center gap-3 border-b border-ivory/20 py-2 md:w-80">
            <IconSearch className="text-ivory/40" />
            <input defaultValue={q} onChange={(e) => update({ q: e.target.value || null })} placeholder={t.shop.search} className="w-full bg-transparent text-sm outline-none placeholder:text-ivory/30" aria-label={t.shop.search} data-testid="collection-search" />
          </label>
          <select value={sort} onChange={(e) => update({ sort: e.target.value === "featured" ? null : e.target.value })} className="field-box !w-auto" aria-label={t.shop.sort} data-testid="sort">
            <option value="featured">{t.shop.sortFeatured}</option>
            <option value="new">{t.shop.sortNew}</option>
            <option value="price-asc">{t.shop.sortPriceAsc}</option>
            <option value="price-desc">{t.shop.sortPriceDesc}</option>
            <option value="name">{t.shop.sortName}</option>
          </select>
          <button onClick={() => setDrawer(true)} className="flex items-center gap-2 border border-ivory/20 px-3 py-2.5 lg:hidden" aria-label={t.shop.filters}>
            <IconFilter /> {activeCount > 0 && <span className="text-xs text-gold">{activeCount}</span>}
          </button>
        </div>
      </div>

      <div className="grid gap-12 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block" aria-label={t.shop.filters}>
          <div className="sticky top-28">{Filters}</div>
        </aside>
        <div>
          {filtered.length === 0 ? (
            <div className="py-24 text-center">
              <p className="font-display text-3xl text-ivory/60">{t.shop.noResults}</p>
              <button onClick={() => router.replace(pathname)} className="btn btn-ghost mt-8">{t.shop.clear}</button>
            </div>
          ) : (
            <motion.div layout className="grid grid-cols-2 gap-x-3 gap-y-12 md:grid-cols-3 md:gap-x-5">
              <AnimatePresence mode="popLayout">
                {filtered.map((p, i) => (
                  <motion.div key={p.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.5 }}>
                    <ProductCard product={p} index={i} priority={i < 3} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {drawer && (
          <>
            <motion.div className="fixed inset-0 z-[70] bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.div data-lenis-prevent className="fixed inset-x-0 bottom-0 z-[71] max-h-[85vh] overflow-y-auto border-t border-gold/20 bg-coal p-6" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} role="dialog" aria-label={t.shop.filters}>
              <div className="mb-6 flex items-center justify-between">
                <h2 className="font-display text-3xl">{t.shop.filters}</h2>
                <button onClick={() => setDrawer(false)} aria-label={t.common.close}><IconClose width={24} height={24} /></button>
              </div>
              {Filters}
              <button onClick={() => setDrawer(false)} className="btn btn-gold mt-8 w-full">{t.shop.apply} ({filtered.length})</button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
