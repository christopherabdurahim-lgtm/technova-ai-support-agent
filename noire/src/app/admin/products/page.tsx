import Image from "next/image";
import Link from "next/link";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { Plus } from "lucide-react";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/money";
import { Empty, PageHeader, Pagination } from "@/components/admin/ui";
import { AdminSearch } from "@/components/admin/search";
import { cn } from "@/lib/utils";

export const metadata = { title: "Products" };
const PER = 20;

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string; notice?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: SQL[] = [];
  if (sp.q) where.push(or(ilike(products.name, `%${sp.q}%`), ilike(products.slug, `%${sp.q}%`))!);
  if (sp.status && ["active", "draft", "archived"].includes(sp.status)) where.push(eq(products.status, sp.status as "active"));
  const w = where.length ? and(...where) : undefined;
  const [rows, [{ count }], s] = await Promise.all([
    db.select({
      id: products.id, name: products.name, slug: products.slug, images: products.images, price: products.price, status: products.status,
      featured: products.featured, category: categories.name, updatedAt: products.updatedAt,
      stock: sql<number>`coalesce((select sum(v.stock) from variants v where v.product_id = "products"."id"),0)::int`,
      variants: sql<number>`(select count(*) from variants v where v.product_id = "products"."id")::int`,
    }).from(products).leftJoin(categories, eq(categories.id, products.categoryId)).where(w).orderBy(desc(products.updatedAt)).limit(PER).offset((page - 1) * PER),
    db.select({ count: sql<number>`count(*)::int` }).from(products).where(w),
    getSettings(),
  ]);
  const qs = (o: Record<string, string | undefined>) => {
    const p = new URLSearchParams(Object.entries({ q: sp.q, status: sp.status, ...o }).filter(([, v]) => v) as [string, string][]);
    return `/admin/products${p.toString() ? `?${p}` : ""}`;
  };
  return (
    <>
      <PageHeader title="Products" description={`${count} products in the catalogue.`} actions={<Link href="/admin/products/new" className="btn btn-primary btn-sm" data-testid="new-product"><Plus className="size-4" /> New product</Link>} />
      {sp.notice && <p className="mb-4 rounded-xl bg-primary/10 px-4 py-3 text-sm">{sp.notice === "archived" ? "The product has order history, so it was archived instead of deleted." : "Product deleted."}</p>}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <AdminSearch placeholder="Search products…" />
        <div className="flex gap-1">
          {[undefined, "active", "draft", "archived"].map((st) => (
            <Link key={st ?? "all"} href={qs({ status: st, page: undefined })} className={cn("chip !h-9", (sp.status ?? undefined) === st && "!bg-bone !text-ink")}>{st ? st[0].toUpperCase() + st.slice(1) : "All"}</Link>
          ))}
        </div>
      </div>
      {rows.length === 0 ? <Empty>No products match.</Empty> : (
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="table">
            <thead><tr><th>Product</th><th>Category</th><th>Status</th><th className="text-right">Price</th><th className="text-right">Stock</th><th /></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} data-testid="admin-product-row">
                  <td>
                    <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 hover:text-primary">
                      <span className="relative aspect-[4/5] w-10 shrink-0 overflow-hidden rounded-md bg-panel">{p.images[0] && <Image src={p.images[0]} alt="" fill sizes="40px" className="object-cover" />}</span>
                      <span><span className="block">{p.name}</span><span className="text-xs text-mist">/{p.slug}{p.featured ? " · Featured" : ""}</span></span>
                    </Link>
                  </td>
                  <td className="text-smoke">{p.category ?? "—"}</td>
                  <td><span className={cn("rounded-full px-2 py-0.5 text-xs", p.status === "active" ? "bg-emerald-400/15 text-emerald-300" : p.status === "draft" ? "bg-accent/15 text-accent" : "bg-bone/10 text-mist")}>{p.status}</span></td>
                  <td className="text-right font-mono">{formatMoney(p.price, s.currency, s.locale)}</td>
                  <td className={cn("text-right font-mono", p.stock === 0 ? "text-red-300" : p.stock < 10 ? "text-accent" : "")}>{p.stock}<span className="text-mist"> / {p.variants}v</span></td>
                  <td className="text-right"><Link href={`/admin/products/${p.id}`} className="text-xs text-smoke hover:text-bone">Edit</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} pages={Math.ceil(count / PER)} href={(n) => qs({ page: String(n) })} />
    </>
  );
}
