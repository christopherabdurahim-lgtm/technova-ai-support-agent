import Link from "next/link";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/money";
import { formatDate, cn } from "@/lib/utils";
import { Empty, PageHeader, Pagination } from "@/components/admin/ui";
import { AdminSearch } from "@/components/admin/search";

export const metadata = { title: "Customers" };
const PER = 25;
const SORTS = { recent: "Newest", spent: "Top spenders", orders: "Most orders" } as const;

export default async function AdminCustomers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; sort?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const sort = (sp.sort && sp.sort in SORTS ? sp.sort : "recent") as keyof typeof SORTS;
  const where: SQL[] = [eq(users.role, "customer")];
  if (sp.q) where.push(or(ilike(users.email, `%${sp.q}%`), ilike(users.name, `%${sp.q}%`))!);
  const w = and(...where);
  const spent = sql<number>`coalesce((select sum(o.total) from orders o where o.user_id = "users"."id" and o.status <> 'cancelled'),0)::int`;
  const count = sql<number>`(select count(*) from orders o where o.user_id = "users"."id")::int`;
  const last = sql<string | null>`(select max(o.created_at) from orders o where o.user_id = "users"."id")`;
  const [rows, [{ total }], s] = await Promise.all([
    db.select({ id: users.id, name: users.name, email: users.email, createdAt: users.createdAt, spent, orders: count, last })
      .from(users).where(w)
      .orderBy(sort === "spent" ? desc(spent) : sort === "orders" ? desc(count) : desc(users.createdAt))
      .limit(PER).offset((page - 1) * PER),
    db.select({ total: sql<number>`count(*)::int` }).from(users).where(w),
    getSettings(),
  ]);
  const qs = (o: Record<string, string | undefined>) => {
    const p = new URLSearchParams(Object.entries({ q: sp.q, sort: sp.sort, ...o }).filter(([, v]) => v) as [string, string][]);
    return `/admin/customers${p.toString() ? `?${p}` : ""}`;
  };
  return (
    <>
      <PageHeader title="Customers" description={`${total} registered customers. Guest orders appear under Orders.`} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <AdminSearch placeholder="Name or email…" />
        <div className="flex gap-1">
          {Object.entries(SORTS).map(([k, v]) => <Link key={k} href={qs({ sort: k === "recent" ? undefined : k, page: undefined })} className={cn("chip !h-9", sort === k && "!bg-bone !text-ink")}>{v}</Link>)}
        </div>
      </div>
      {rows.length === 0 ? <Empty>No customers match.</Empty> : (
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="table">
            <thead><tr><th>Customer</th><th>Joined</th><th>Last order</th><th className="text-right">Orders</th><th className="text-right">Lifetime spend</th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} data-testid="admin-customer-row">
                  <td><Link href={`/admin/customers/${c.id}`} className="hover:text-primary"><span className="block">{c.name}</span><span className="text-xs text-mist">{c.email}</span></Link></td>
                  <td className="whitespace-nowrap text-smoke">{formatDate(c.createdAt, s.locale)}</td>
                  <td className="whitespace-nowrap text-smoke">{c.last ? formatDate(c.last, s.locale) : "—"}</td>
                  <td className="text-right font-mono">{c.orders}</td>
                  <td className="text-right font-mono">{formatMoney(c.spent, s.currency, s.locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} pages={Math.ceil(total / PER)} href={(p) => qs({ page: String(p) })} />
    </>
  );
}
