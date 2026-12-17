import Link from "next/link";
import { getKpis, getPaymentSplit, getRevenueSeries, getSalesByCategory, getTopCustomers, getTopProducts } from "@/lib/admin/analytics";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/money";
import { Card, PageHeader, Stat } from "@/components/admin/ui";
import { HBarChart, RevenueChart } from "@/components/admin/charts";
import { METHOD_LABEL } from "@/components/orders/order-summary";
import { cn } from "@/lib/utils";

export const metadata = { title: "Analytics" };
const RANGES = [7, 30, 90, 365];

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const d = Number((await searchParams).days);
  const days = RANGES.includes(d) ? d : 30;
  const [s, kpi, series, cats, pay, top, customers] = await Promise.all([
    getSettings(), getKpis(days), getRevenueSeries(days), getSalesByCategory(days), getPaymentSplit(days), getTopProducts(days, 10), getTopCustomers(8),
  ]);
  const m = (n: number) => formatMoney(n, s.currency, s.locale);
  return (
    <>
      <PageHeader
        title="Sales analytics"
        description={`Gross sales exclude cancelled orders. Period: last ${days} days.`}
        actions={
          <div className="flex rounded-full border border-line p-1" role="group" aria-label="Date range">
            {RANGES.map((r) => (
              <Link key={r} href={`/admin/analytics?days=${r}`} aria-current={r === days ? "true" : undefined} className={cn("rounded-full px-3 py-1.5 text-xs", r === days ? "bg-bone text-ink" : "text-smoke hover:text-bone")}>{r === 365 ? "12m" : `${r}d`}</Link>
            ))}
          </div>
        }
      />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Gross sales" value={m(kpi.revenue)} delta={kpi.revenueDelta} hint="vs previous period" />
        <Stat label="Orders" value={String(kpi.orders)} delta={kpi.ordersDelta} hint="vs previous period" />
        <Stat label="Average order" value={m(kpi.aov)} delta={kpi.aovDelta} hint="vs previous period" />
        <Stat label="Unique buyers" value={String(kpi.buyers)} hint="by email" />
      </div>
      <Card title="Revenue per day" className="mt-3"><RevenueChart data={series} height={320} /></Card>
      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        <Card title="Sales by category"><HBarChart data={cats.map((c) => ({ name: c.name, value: c.revenue }))} /></Card>
        <Card title="Revenue by payment method"><HBarChart data={pay.map((p) => ({ name: METHOD_LABEL[p.method], value: p.revenue }))} /></Card>
      </div>
      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        <Card title="Best-selling products">
          <div className="-mx-5 overflow-x-auto">
            <table className="table">
              <thead><tr><th>Product</th><th className="text-right">Units</th><th className="text-right">Revenue</th></tr></thead>
              <tbody>{top.map((p) => <tr key={p.slug}><td>{p.name}</td><td className="text-right font-mono">{p.units}</td><td className="text-right font-mono">{m(p.revenue)}</td></tr>)}</tbody>
            </table>
          </div>
        </Card>
        <Card title="Top customers · all time">
          <div className="-mx-5 overflow-x-auto">
            <table className="table">
              <thead><tr><th>Customer</th><th className="text-right">Orders</th><th className="text-right">Spent</th></tr></thead>
              <tbody>{customers.map((c) => <tr key={c.email}><td><p>{c.name}</p><p className="text-xs text-mist">{c.email}</p></td><td className="text-right font-mono">{c.orders}</td><td className="text-right font-mono">{m(c.spent)}</td></tr>)}</tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
