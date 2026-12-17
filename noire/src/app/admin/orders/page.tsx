import Link from "next/link";
import { desc, sql } from "drizzle-orm";
import { ORDER_STATUSES as STATUSES, PAYMENT_STATUSES as PAYMENTS, orderFilters, type OrderSP as SP } from "@/lib/admin/order-filters";
import { Download } from "lucide-react";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/money";
import { formatDate, cn } from "@/lib/utils";
import { Empty, PageHeader, Pagination } from "@/components/admin/ui";
import { AdminSearch } from "@/components/admin/search";
import { METHOD_LABEL, STATUS_LABEL, StatusBadge } from "@/components/orders/order-summary";

export const metadata = { title: "Orders" };
const PER = 25;
export default async function AdminOrders({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const w = orderFilters(sp);
  const [rows, [{ count }], counts, s] = await Promise.all([
    db.select({
      id: orders.id, number: orders.number, customerName: orders.customerName, email: orders.email, createdAt: orders.createdAt,
      status: orders.status, paymentStatus: orders.paymentStatus, paymentMethod: orders.paymentMethod, total: orders.total, currency: orders.currency,
      items: sql<number>`(select coalesce(sum(quantity),0) from order_items oi where oi.order_id = "orders"."id")::int`,
    }).from(orders).where(w).orderBy(desc(orders.createdAt)).limit(PER).offset((page - 1) * PER),
    db.select({ count: sql<number>`count(*)::int` }).from(orders).where(w),
    db.select({ status: orders.status, n: sql<number>`count(*)::int` }).from(orders).groupBy(orders.status),
    getSettings(),
  ]);
  const qs = (o: Partial<SP>) => {
    const p = new URLSearchParams(Object.entries({ q: sp.q, status: sp.status, payment: sp.payment, ...o }).filter(([, v]) => v) as [string, string][]);
    return `/admin/orders${p.toString() ? `?${p}` : ""}`;
  };
  const exportQs = new URLSearchParams(Object.entries({ q: sp.q, status: sp.status, payment: sp.payment }).filter(([, v]) => v) as [string, string][]);
  return (
    <>
      <PageHeader title="Orders" description={`${count} orders${sp.status || sp.payment || sp.q ? " match your filters" : ""}.`} actions={<a href={`/api/admin/orders/export?${exportQs}`} className="btn btn-ghost btn-sm" data-testid="export-orders"><Download className="size-4" /> Export CSV</a>} />
      <div className="mb-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <AdminSearch placeholder="Order #, name or email…" />
        <form className="flex items-center" action="/admin/orders">
          {sp.q && <input type="hidden" name="q" value={sp.q} />}
          {sp.status && <input type="hidden" name="status" value={sp.status} />}
          <label className="sr-only" htmlFor="payment-filter">Payment status</label>
          <select id="payment-filter" name="payment" defaultValue={sp.payment ?? ""} className="field !h-9 !w-auto !py-0 !text-sm">
            <option value="">Any payment</option>
            {PAYMENTS.map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}
          </select>
          <button className="btn btn-ghost btn-sm ml-2">Apply</button>
        </form>
        </div>
        <div className="flex flex-wrap gap-1">
          <Link href={qs({ status: undefined, page: undefined })} className={cn("chip !h-9", !sp.status && "!bg-bone !text-ink")}>All</Link>
          {STATUSES.map((st) => (
            <Link key={st} href={qs({ status: st, page: undefined })} className={cn("chip !h-9", sp.status === st && "!bg-bone !text-ink")} data-testid={`filter-${st}`}>
              {STATUS_LABEL[st]} <span className="font-mono text-[0.65rem] opacity-60">{counts.find((c) => c.status === st)?.n ?? 0}</span>
            </Link>
          ))}
        </div>
      </div>
      {rows.length === 0 ? <Empty>No orders match.</Empty> : (
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="table">
            <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Items</th><th>Payment</th><th>Status</th><th className="text-right">Total</th></tr></thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id} data-testid="admin-order-row">
                  <td><Link href={`/admin/orders/${o.id}`} className="font-mono text-xs hover:text-primary">{o.number}</Link></td>
                  <td><span className="block">{o.customerName}</span><span className="text-xs text-mist">{o.email}</span></td>
                  <td className="whitespace-nowrap text-smoke">{formatDate(o.createdAt, s.locale)}</td>
                  <td className="font-mono">{o.items}</td>
                  <td><StatusBadge status={o.paymentStatus} kind="payment" /><span className="mt-1 block text-[0.65rem] text-mist">{METHOD_LABEL[o.paymentMethod]}</span></td>
                  <td><StatusBadge status={o.status} /></td>
                  <td className="text-right font-mono">{formatMoney(o.total, o.currency, s.locale)}</td>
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
