"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronLeft, ChevronRight, LayoutGrid, Rows3, SlidersHorizontal, X } from "lucide-react";
import { SORTS, type ProductCard as Card, type ProductFilters } from "@/lib/catalog-shared";
import { ProductCard } from "@/components/product/product-card";
import { SplitReveal } from "@/components/motion/reveal";
import { useMoney } from "@/components/providers/settings-provider";
import { useEscape, useLockScroll } from "@/hooks/use-lock-scroll";
import { cn } from "@/lib/utils";

type Facets = { colors: { name: string; hex: string }[]; sizes: string[]; priceMin: number; priceMax: number };
type Opt = { slug: string; name: string; count: number };

export function ShopView({ result, facets, categories, collections, filters, heading, eyebrow, intro }: {
  result: { items: Card[]; total: number; page: number; pages: number };
  facets: Facets;
  categories: Opt[];
  collections: Opt[];
  filters: ProductFilters;
  heading: string;
  eyebrow: string;
  intro: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [sheet, setSheet] = useState(false);
  const [dense, setDense] = useState(false);
  const money = useMoney();

  const update = useCallback(
    (mut: (p: URLSearchParams) => void) => {
      const p = new URLSearchParams(params.toString());
      mut(p);
      p.delete("page");
      start(() => router.replace(`${pathname}${p.toString() ? `?${p}` : ""}`, { scroll: false }));
    },
    [params, pathname, router],
  );
  const setParam = (key: string, value: string | null) => update((p) => (value ? p.set(key, value) : p.delete(key)));
  const setParams = (o: Record<string, string | null>) =>
    update((p) => Object.entries(o).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k))));
  const toggleList = (key: string, value: string) =>
    update((p) => {
      const cur = (p.get(key) ?? "").split(",").filter(Boolean);
      const next = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value];
      next.length ? p.set(key, next.join(",")) : p.delete(key);
    });

  const active: { label: string; clear: () => void }[] = [];
  if (filters.q) active.push({ label: `“${filters.q}”`, clear: () => setParam("q", null) });
  if (filters.category) active.push({ label: categories.find((c) => c.slug === filters.category)?.name ?? filters.category, clear: () => setParam("category", null) });
  if (filters.collection) active.push({ label: collections.find((c) => c.slug === filters.collection)?.name ?? filters.collection, clear: () => setParam("collection", null) });
  filters.colors?.forEach((c) => active.push({ label: c, clear: () => toggleList("color", c) }));
  filters.sizes?.forEach((s) => active.push({ label: `Size ${s}`, clear: () => toggleList("size", s) }));
  if (filters.min) active.push({ label: `From ${money(filters.min)}`, clear: () => setParam("min", null) });
  if (filters.max) active.push({ label: `Up to ${money(filters.max)}`, clear: () => setParam("max", null) });
  if (filters.inStock) active.push({ label: "In stock", clear: () => setParam("stock", null) });
  if (filters.onSale) active.push({ label: "On sale", clear: () => setParam("sale", null) });

  const clearAll = () => start(() => router.replace(pathname, { scroll: false }));
  const pageHref = (n: number) => {
    const p = new URLSearchParams(params.toString());
    n > 1 ? p.set("page", String(n)) : p.delete("page");
    return `${pathname}${p.toString() ? `?${p}` : ""}`;
  };

  const panel = (
    <FilterPanel
      facets={facets}
      categories={categories}
      collections={collections}
      filters={filters}
      setParam={setParam}
      setParams={setParams}
      toggleList={toggleList}
    />
  );

  return (
    <div className="pt-32 md:pt-40">
      <div className="container-x">
        <div className="flex flex-col gap-6 border-b border-line pb-10 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <SplitReveal key={heading} as="h1" text={heading} immediate className="display mt-3 text-6xl md:text-8xl" />
            {intro && <p className="mt-4 max-w-xl text-smoke">{intro}</p>}
          </div>
          <p className="font-mono text-xs text-smoke" aria-live="polite">
            {result.total} {result.total === 1 ? "piece" : "pieces"}
          </p>
        </div>

        {/* toolbar */}
        <div className="sticky top-16 z-30 -mx-[clamp(1.1rem,4vw,3.5rem)] flex items-center justify-between gap-3 bg-ink/80 px-[clamp(1.1rem,4vw,3.5rem)] py-3 backdrop-blur-xl md:top-[4.5rem]">
          <button onClick={() => setSheet(true)} className="btn btn-ghost btn-sm lg:hidden" data-testid="open-filters">
            <SlidersHorizontal className="size-4" /> Filter {active.length > 0 && <span className="grid size-5 place-items-center rounded-full bg-primary text-[0.6rem] text-white">{active.length}</span>}
          </button>
          <div className="hidden min-w-0 flex-1 flex-wrap items-center gap-2 lg:flex">
            {active.map((a) => (
              <button key={a.label} onClick={a.clear} className="chip !h-8 !text-xs" aria-label={`Remove filter ${a.label}`}>
                {a.label} <X className="size-3" />
              </button>
            ))}
            {active.length > 1 && <button onClick={clearAll} className="link-underline ml-2 text-xs text-smoke">Clear all</button>}
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="sort" className="sr-only">Sort by</label>
            <select id="sort" value={filters.sort} onChange={(e) => setParam("sort", e.target.value === "featured" ? null : e.target.value)} className="field !h-10 !w-auto !rounded-full !text-xs" data-testid="sort-select">
              {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <div className="hidden items-center rounded-full border border-line p-1 md:flex">
              <button onClick={() => setDense(false)} aria-pressed={!dense} aria-label="Large grid" className={cn("grid size-8 place-items-center rounded-full", !dense && "bg-bone text-ink")}><Rows3 className="size-3.5" /></button>
              <button onClick={() => setDense(true)} aria-pressed={dense} aria-label="Dense grid" className={cn("grid size-8 place-items-center rounded-full", dense && "bg-bone text-ink")}><LayoutGrid className="size-3.5" /></button>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-10 lg:grid-cols-[15rem_1fr] xl:grid-cols-[17rem_1fr]">
          <aside className="hidden lg:block" aria-label="Filters">
            <div className="sticky top-40">{panel}</div>
          </aside>

          <section aria-label="Products" aria-busy={pending} className={cn("transition-opacity duration-300", pending && "opacity-40")}>
            {result.items.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-line py-28 text-center">
                <p className="font-display text-4xl">Nothing matches — yet.</p>
                <p className="mt-3 max-w-sm text-sm text-smoke">Try removing a filter or searching for something else.</p>
                <button onClick={clearAll} className="btn btn-primary mt-8">Reset filters</button>
              </div>
            ) : (
              <motion.div layout className={cn("grid gap-x-3 gap-y-10 md:gap-x-5", dense ? "grid-cols-2 md:grid-cols-3 xl:grid-cols-4" : "grid-cols-2 xl:grid-cols-3")}>
                <AnimatePresence mode="popLayout">
                  {result.items.map((p, i) => (
                    <motion.div key={p.id} layout initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.6, delay: Math.min(i, 8) * 0.04, ease: [0.16, 1, 0.3, 1] }}>
                      <ProductCard product={p} priority={i < 3} sizes={dense ? "(min-width:1280px) 20vw, (min-width:768px) 28vw, 50vw" : "(min-width:1280px) 27vw, 50vw"} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            )}

            {result.pages > 1 && (
              <nav className="mt-16 flex items-center justify-center gap-2" aria-label="Pagination">
                {result.page > 1 ? (
                  <Link href={pageHref(result.page - 1)} className="grid size-11 place-items-center rounded-full border border-line hover:border-bone" aria-label="Previous page"><ChevronLeft className="size-4" /></Link>
                ) : <span className="grid size-11 place-items-center rounded-full border border-line opacity-30"><ChevronLeft className="size-4" /></span>}
                {Array.from({ length: result.pages }, (_, i) => i + 1).map((n) => (
                  <Link key={n} href={pageHref(n)} aria-current={n === result.page ? "page" : undefined} className={cn("grid size-11 place-items-center rounded-full font-mono text-xs", n === result.page ? "bg-bone text-ink" : "border border-line hover:border-bone")}>
                    {n}
                  </Link>
                ))}
                {result.page < result.pages ? (
                  <Link href={pageHref(result.page + 1)} className="grid size-11 place-items-center rounded-full border border-line hover:border-bone" aria-label="Next page" data-testid="next-page"><ChevronRight className="size-4" /></Link>
                ) : <span className="grid size-11 place-items-center rounded-full border border-line opacity-30"><ChevronRight className="size-4" /></span>}
              </nav>
            )}
          </section>
        </div>
      </div>

      <MobileSheet open={sheet} onClose={() => setSheet(false)} total={result.total} onClear={clearAll} activeCount={active.length}>
        {panel}
      </MobileSheet>
    </div>
  );
}

function Section({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-line py-5">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center justify-between text-left">
        <span className="eyebrow !text-bone">{title}</span>
        <span className={cn("text-lg leading-none transition", open && "rotate-45")}>+</span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
            <div className="pt-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterPanel({ facets, categories, collections, filters, setParam, setParams, toggleList }: {
  facets: Facets; categories: Opt[]; collections: Opt[]; filters: ProductFilters;
  setParam: (k: string, v: string | null) => void; setParams: (o: Record<string, string | null>) => void; toggleList: (k: string, v: string) => void;
}) {
  const [min, setMin] = useState(filters.min ? String(filters.min / 100) : "");
  const [max, setMax] = useState(filters.max ? String(filters.max / 100) : "");
  useEffect(() => { setMin(filters.min ? String(filters.min / 100) : ""); setMax(filters.max ? String(filters.max / 100) : ""); }, [filters.min, filters.max]);
  const applyPrice = () => setParams({ min: min || null, max: max || null });

  return (
    <div className="text-sm">
      <Section title="Category">
        <ul className="space-y-1">
          <li>
            <button onClick={() => setParam("category", null)} className={cn("flex w-full items-center justify-between py-1.5 transition hover:text-bone", !filters.category ? "text-bone" : "text-smoke")}>
              All categories
            </button>
          </li>
          {categories.map((c) => (
            <li key={c.slug}>
              <button onClick={() => setParam("category", filters.category === c.slug ? null : c.slug)} aria-pressed={filters.category === c.slug} className={cn("flex w-full items-center justify-between py-1.5 transition hover:text-bone", filters.category === c.slug ? "text-bone" : "text-smoke")} data-testid={`filter-category-${c.slug}`}>
                <span className="flex items-center gap-2">{filters.category === c.slug && <span className="size-1.5 rounded-full bg-accent" />}{c.name}</span>
                <span className="font-mono text-[0.65rem] text-mist">{c.count}</span>
              </button>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Collection" defaultOpen={false}>
        <div className="flex flex-wrap gap-2">
          {collections.map((c) => (
            <button key={c.slug} onClick={() => setParam("collection", filters.collection === c.slug ? null : c.slug)} aria-pressed={filters.collection === c.slug} className="chip">{c.name}</button>
          ))}
        </div>
      </Section>
      <Section title="Colour">
        <div className="flex flex-wrap gap-2.5">
          {facets.colors.map((c) => {
            const on = filters.colors?.includes(c.name);
            return (
              <button key={c.name} onClick={() => toggleList("color", c.name)} aria-pressed={on} title={c.name} aria-label={`Colour ${c.name}`} className={cn("relative grid size-8 place-items-center rounded-full ring-1 ring-bone/20 ring-offset-2 ring-offset-ink transition", on && "ring-2 ring-primary")} style={{ background: c.hex }} data-testid={`filter-color-${c.name}`}>
                {on && <Check className="size-3.5 mix-blend-difference" />}
              </button>
            );
          })}
        </div>
      </Section>
      <Section title="Size">
        <div className="flex flex-wrap gap-2">
          {facets.sizes.map((s) => (
            <button key={s} onClick={() => toggleList("size", s)} aria-pressed={filters.sizes?.includes(s)} className="chip !h-9 !min-w-11 justify-center !px-3" data-testid={`filter-size-${s}`}>{s}</button>
          ))}
        </div>
      </Section>
      <Section title="Price">
        <form onSubmit={(e) => { e.preventDefault(); applyPrice(); }} className="space-y-3">
          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="pmin">Minimum price</label>
            <input id="pmin" inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/[^0-9]/g, ""))} placeholder={String(Math.floor(facets.priceMin / 100))} className="field !h-10" data-testid="price-min" />
            <span className="text-mist">—</span>
            <label className="sr-only" htmlFor="pmax">Maximum price</label>
            <input id="pmax" inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/[^0-9]/g, ""))} placeholder={String(Math.ceil(facets.priceMax / 100))} className="field !h-10" data-testid="price-max" />
          </div>
          <button className="btn btn-ghost btn-sm w-full" data-testid="price-apply">Apply price</button>
        </form>
      </Section>
      <Section title="Availability">
        <label className="flex items-center gap-3 py-1.5 text-smoke">
          <input type="checkbox" checked={!!filters.inStock} onChange={(e) => setParam("stock", e.target.checked ? "1" : null)} className="size-4 accent-[var(--brand-primary)]" data-testid="filter-instock" />
          In stock only
        </label>
        <label className="flex items-center gap-3 py-1.5 text-smoke">
          <input type="checkbox" checked={!!filters.onSale} onChange={(e) => setParam("sale", e.target.checked ? "1" : null)} className="size-4 accent-[var(--brand-primary)]" />
          On sale
        </label>
      </Section>
    </div>
  );
}

function MobileSheet({ open, onClose, children, total, onClear, activeCount }: { open: boolean; onClose: () => void; children: React.ReactNode; total: number; onClear: () => void; activeCount: number }) {
  useLockScroll(open);
  useEscape(onClose, open);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <motion.button aria-label="Close filters" className="absolute inset-0 bg-ink/70 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            className="glass-strong absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-[1.75rem] !border-b-0"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => info.offset.y > 120 && onClose()}
          >
            <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-bone/25" />
            <div className="flex items-center justify-between px-6 pb-2 pt-4">
              <h2 className="font-display text-3xl">Filter</h2>
              {activeCount > 0 && <button onClick={onClear} className="link-underline text-xs text-smoke">Clear all</button>}
            </div>
            <div className="flex-1 overflow-y-auto px-6" data-lenis-prevent>{children}</div>
            <div className="border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button onClick={onClose} className="btn btn-primary w-full" data-testid="apply-filters">Show {total} {total === 1 ? "piece" : "pieces"}</button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
