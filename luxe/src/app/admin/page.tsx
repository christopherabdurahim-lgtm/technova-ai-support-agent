import Link from "next/link";
import { db } from "@/lib/server/db";
import { OrdersChart } from "@/components/admin/orders-chart";
import { PageTitle } from "@/components/admin/ui";
import { formatUZS } from "@/lib/format";

export default async function Dashboard() {
  const [orders, inquiries, products, reviews] = await Promise.all([db.list("orders"), db.list("inquiries"), db.list("products"), db.list("reviews")]);
  const live = orders.filter((o) => o.status !== "cancelled");
  const revenue = live.reduce((s, o) => s + o.total, 0);
  const lowStock = products.flatMap((p) => p.variants.filter((v) => v.stock <= 3).map((v) => ({ p, v })));
  const today = new Date();
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (13 - i));
    const key = d.toISOString().slice(0, 10);
    const list = live.filter((o) => o.createdAt.slice(0, 10) === key);
    return { date: key, count: list.length, revenue: list.reduce((s, o) => s + o.total, 0) };
  });
  const tiles: [string, string, string][] = [
    ["Orders", String(orders.length), `${orders.filter((o) => o.status === "new").length} awaiting confirmation`],
    ["Order value", formatUZS(revenue, "en"), "Excluding cancelled orders"],
    ["New inquiries", String(inquiries.filter((i) => i.status === "new").length), `${reviews.filter((r) => !r.approved).length} reviews to moderate`],
    ["Low-stock SKUs", String(lowStock.length), "3 units or fewer"],
  ];
  return (
    <>
      <PageTitle title="Dashboard" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map(([k, v, sub]) => (
          <div key={k} className="rounded border border-ivory/10 bg-coal p-5">
            <p className="text-[10px] tracking-[0.18em] text-ivory/50 uppercase">{k}</p>
            <p className="font-display mt-2 text-4xl tabular-nums">{v}</p>
            <p className="mt-1 text-xs text-ivory/45">{sub}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <OrdersChart days={days} />
        <div className="rounded border border-ivory/10 bg-coal p-5">
          <p className="mb-3 text-[10px] tracking-[0.18em] text-ivory/50 uppercase">Low stock</p>
          <ul className="space-y-2 text-sm">
            {lowStock.slice(0, 10).map(({ p, v }) => <li key={v.sku} className="flex justify-between gap-3"><span className="truncate">{p.name} · {v.ml}ml</span><span className="text-gold tabular-nums">{v.stock}</span></li>)}
            {lowStock.length === 0 && <li className="text-ivory/40">All SKUs healthy.</li>}
          </ul>
          <Link href="/admin/inventory" className="mt-4 inline-block text-xs text-gold">Manage inventory →</Link>
        </div>
      </div>
      <div className="mt-6 rounded border border-ivory/10 bg-coal p-5">
        <p className="mb-3 text-[10px] tracking-[0.18em] text-ivory/50 uppercase">Latest orders</p>
        <ul className="divide-y divide-ivory/[0.07] text-sm">
          {orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6).map((o) => (
            <li key={o.id} className="flex flex-wrap justify-between gap-3 py-2.5"><Link href={`/admin/orders?id=${o.id}`} className="font-medium hover:text-gold">{o.number}</Link><span className="text-ivory/60">{o.customer.name}</span><span>{o.status}</span><span className="tabular-nums">{formatUZS(o.total, "en")}</span></li>
          ))}
          {orders.length === 0 && <li className="py-2 text-ivory/40">No orders yet.</li>}
        </ul>
      </div>
    </>
  );
}
