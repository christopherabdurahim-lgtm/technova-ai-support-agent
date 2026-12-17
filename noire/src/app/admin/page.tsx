import Image from "next/image";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { getKpis, getLowStock, getOrdersByStatus, getRecentOrders, getRevenueSeries, getTopProducts } from "@/lib/admin/analytics";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { Card, PageHeader, Stat } from "@/components/admin/ui";
import { HBarChart, RevenueChart } from "@/components/admin/charts";
import { StatusBadge, STATUS_LABEL } from "@/components/orders/order-summary";

export const metadata = { title: "Dashboard" };

export default async function AdminDashboard() {
  const [s, kpi, series, byStatus, top, low, recent] = await Promise.all([
    getSettings(), getKpis(30), getRevenueSeries(30), getOrdersByStatus(), getTopProducts(30), getLowStock(), getRecentOrders(),
  ]);
  const m = (n: number) => formatMoney(n, s.currency, s.locale);
  const statusOrder = ["pending", "processing", "shipped", "delivered", "cancelled"];
  return (
    <>
      <PageHeader title="Dashboard" description="Last 30 days, compared with the 30 days before." actions={<Link href="/admin/analytics" className="btn btn-ghost btn-sm">Full analytics</Link>} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Gross sales" value={m(kpi.revenue)} delta={kpi.revenueDelta} hint="vs previous 30 days" />
        <Stat label="Orders" value={String(kpi.orders)} delta={kpi.ordersDelta} hint="vs previous 30 days" />
        <Stat label="Average order" value={m(kpi.aov)} delta={kpi.aovDelta} hint="vs previous 30 days" />
        <Stat label="To fulfil" value={String(kpi.toFulfil)} hint={`${kpi.totalCustomers} registered customers`} />
      </div>
      <div className="mt-3 grid gap-3 xl:grid-cols-3">
        <Card title="Revenue" className="xl:col-span-2"><RevenueChart data={series} /></Card>
        <Card title="Orders by status">
          <HBarChart format="count" data={statusOrder.map((st) => ({ name: STATUS_LABEL[st], value: byStatus.find((b) => b.status === st)?.count ?? 0 }))} />
        </Card>
      </div>
      <div className="mt-3 grid gap-3 xl:grid-cols-3">
        <Card title="Recent orders" className="xl:col-span-2" action={<Link href="/admin/orders" className="text-xs text-smoke hover:text-bone">View all</Link>}>
          <div className="-mx-5 overflow-x-auto">
            <table className="table">
              <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th className="text-right">Total</th></tr></thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id}>
                    <td><Link href={`/admin/orders/${o.id}`} className="font-mono text-xs hover:text-primary">{o.number}</Link></td>
                    <td className="whitespace-nowrap">{o.customerName}</td>
                    <td className="whitespace-nowrap text-smoke">{formatDate(o.createdAt, s.locale)}</td>
                    <td><StatusBadge status={o.status} /></td>
                    <td className="text-right font-mono">{formatMoney(o.total, o.currency, s.locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <div className="space-y-3">
          <Card title="Top products · 30 days">
            <ul className="space-y-3">
              {top.map((p) => (
                <li key={p.slug} className="flex items-center gap-3">
                  <div className="relative aspect-[4/5] w-9 shrink-0 overflow-hidden rounded-md bg-panel">{p.image && <Image src={p.image} alt="" fill sizes="36px" className="object-cover" />}</div>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm">{p.name}</p><p className="text-xs text-mist">{p.units} sold</p></div>
                  <span className="font-mono text-xs">{m(p.revenue)}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Low stock" action={<Link href="/admin/inventory?filter=low" className="text-xs text-smoke hover:text-bone">Inventory</Link>}>
            {low.length === 0 ? <p className="text-sm text-smoke">All variants are well stocked.</p> : (
              <ul className="space-y-2 text-sm">
                {low.map((v) => (
                  <li key={v.id} className="flex items-center justify-between gap-3">
                    <Link href={`/admin/products/${v.productId}`} className="min-w-0 truncate hover:text-primary">{v.name} <span className="text-mist">· {v.size}</span></Link>
                    <span className={`flex items-center gap-1 font-mono text-xs ${v.stock === 0 ? "text-red-300" : "text-accent"}`}>{v.stock === 0 && <AlertTriangle className="size-3" />}{v.stock}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
