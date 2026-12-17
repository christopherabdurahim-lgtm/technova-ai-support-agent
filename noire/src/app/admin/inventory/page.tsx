import Link from "next/link";
import { and, asc, eq, ilike, lte, ne, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { products, variants } from "@/db/schema";
import { Empty, PageHeader, Pagination, Stat } from "@/components/admin/ui";
import { AdminSearch } from "@/components/admin/search";
import { StockInput } from "@/components/admin/stock-input";
import { cn } from "@/lib/utils";

export const metadata = { title: "Inventory" };
const PER = 50;
const LOW = 3;
const FILTERS = { all: "All variants", low: `Low (≤ ${LOW})`, out: "Out of stock" } as const;

export default async function AdminInventory({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string; page?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const filter = (sp.filter && sp.filter in FILTERS ? sp.filter : "all") as keyof typeof FILTERS;
  const where: SQL[] = [ne(products.status, "archived")];
  if (sp.q) where.push(or(ilike(products.name, `%${sp.q}%`), ilike(variants.sku, `%${sp.q}%`))!);
  if (filter === "low") where.push(lte(variants.stock, LOW));
  if (filter === "out") where.push(eq(variants.stock, 0));
  const w = and(...where);
  const [rows, [{ count }], [totals]] = await Promise.all([
    db.select({ id: variants.id, sku: variants.sku, size: variants.size, color: variants.color, stock: variants.stock, productId: products.id, name: products.name, status: products.status })
      .from(variants).innerJoin(products, eq(products.id, variants.productId)).where(w)
      .orderBy(filter === "all" ? asc(products.name) : asc(variants.stock), asc(products.name), asc(variants.color), asc(variants.size))
      .limit(PER).offset((page - 1) * PER),
    db.select({ count: sql<number>`count(*)::int` }).from(variants).innerJoin(products, eq(products.id, variants.productId)).where(w),
    db.select({
      units: sql<number>`coalesce(sum(${variants.stock}),0)::int`,
      low: sql<number>`count(*) filter (where ${variants.stock} > 0 and ${variants.stock} <= ${LOW})::int`,
      out: sql<number>`count(*) filter (where ${variants.stock} = 0)::int`,
      skus: sql<number>`count(*)::int`,
    }).from(variants).innerJoin(products, eq(products.id, variants.productId)).where(ne(products.status, "archived")),
  ]);
  const qs = (o: Record<string, string | undefined>) => {
    const p = new URLSearchParams(Object.entries({ q: sp.q, filter: sp.filter, ...o }).filter(([, v]) => v) as [string, string][]);
    return `/admin/inventory${p.toString() ? `?${p}` : ""}`;
  };
  return (
    <>
      <PageHeader title="Inventory" description="Edit a quantity and press Enter (or leave the field) to save. Archived products are hidden." />
      <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Units on hand" value={totals.units.toLocaleString()} />
        <Stat label="Variants (SKUs)" value={String(totals.skus)} />
        <Stat label="Low stock" value={String(totals.low)} hint={`1–${LOW} units left`} />
        <Stat label="Out of stock" value={String(totals.out)} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <AdminSearch placeholder="Product or SKU…" />
        <div className="flex gap-1">
          {Object.entries(FILTERS).map(([k, v]) => <Link key={k} href={qs({ filter: k === "all" ? undefined : k, page: undefined })} className={cn("chip !h-9", filter === k && "!bg-bone !text-ink")}>{v}</Link>)}
        </div>
      </div>
      {rows.length === 0 ? <Empty>Nothing here — {filter === "all" ? "no variants match." : "stock levels look healthy."}</Empty> : (
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="table">
            <thead><tr><th>Product</th><th>Variant</th><th>SKU</th><th className="text-right">Stock</th></tr></thead>
            <tbody>
              {rows.map((v) => (
                <tr key={v.id} data-testid="inventory-row">
                  <td><Link href={`/admin/products/${v.productId}`} className="hover:text-primary">{v.name}</Link>{v.status === "draft" && <span className="ml-2 text-xs text-mist">Draft</span>}</td>
                  <td className="text-smoke">{v.color} · {v.size}</td>
                  <td className="font-mono text-xs text-mist">{v.sku}</td>
                  <td className="text-right"><StockInput id={v.id} stock={v.stock} label={`${v.name} ${v.color} ${v.size}`} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} pages={Math.ceil(count / PER)} href={(p) => qs({ page: String(p) })} />
    </>
  );
}
