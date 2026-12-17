import { SORTS, type ProductFilters, type SortKey } from "@/lib/catalog-shared";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const many = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v : v ? v.split(",") : []).map((s) => s.trim()).filter(Boolean).slice(0, 20);

/** Parse shop URL params (prices in major units) into catalogue filters. */
export function parseFilters(sp: SP): ProductFilters {
  const sort = one(sp.sort);
  const min = Number(one(sp.min));
  const max = Number(one(sp.max));
  const page = Number(one(sp.page));
  return {
    q: one(sp.q)?.slice(0, 80) || undefined,
    category: one(sp.category) || undefined,
    collection: one(sp.collection) || undefined,
    colors: many(sp.color),
    sizes: many(sp.size),
    min: Number.isFinite(min) && min > 0 ? Math.round(min * 100) : undefined,
    max: Number.isFinite(max) && max > 0 ? Math.round(max * 100) : undefined,
    inStock: one(sp.stock) === "1",
    onSale: one(sp.sale) === "1",
    sort: sort && sort in SORTS ? (sort as SortKey) : "featured",
    page: Number.isFinite(page) && page > 0 ? Math.floor(page) : 1,
  };
}
