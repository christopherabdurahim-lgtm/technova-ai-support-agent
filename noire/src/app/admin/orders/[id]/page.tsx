import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { db } from "@/db";
import { orderEvents, orders } from "@/db/schema";
import { getSettings } from "@/lib/settings";
import { formatDate } from "@/lib/utils";
import { METHOD_LABEL, OrderSummary, OrderTimeline, StatusBadge } from "@/components/orders/order-summary";
import { OrderActions } from "@/components/admin/order-actions";

export const metadata = { title: "Order" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [order, s] = await Promise.all([
    db.query.orders.findFirst({ where: eq(orders.id, id), with: { items: true, events: { orderBy: [desc(orderEvents.createdAt), desc(orderEvents.id)] }, user: { columns: { id: true, name: true } } } }),
    getSettings(),
  ]);
  if (!order) notFound();
  const dt = (d: Date) => formatDate(d, s.locale, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  return (
    <>
      <Link href="/admin/orders" className="inline-flex items-center gap-2 text-sm text-smoke hover:text-bone"><ArrowLeft className="size-4" /> Orders</Link>
      <div className="mb-8 mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-mono text-3xl md:text-4xl" data-testid="order-number">{order.number}</h1>
          <p className="mt-2 text-sm text-smoke">Placed {dt(order.createdAt)} · {METHOD_LABEL[order.paymentMethod]}{order.paymentProvider ? ` via ${order.paymentProvider}` : ""}</p>
        </div>
        <div className="flex gap-2"><StatusBadge status={order.paymentStatus} kind="payment" /><StatusBadge status={order.status} /></div>
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        <div className="space-y-8 min-w-0">
          <OrderTimeline status={order.status} />
          <div className="rounded-2xl border border-line p-5 text-sm">
            <p className="eyebrow mb-3">Customer</p>
            <p>{order.customerName} {order.user ? <Link href={`/admin/customers/${order.user.id}`} className="ml-2 inline-flex items-center gap-1 text-xs text-primary hover:underline">Account <ExternalLink className="size-3" /></Link> : <span className="ml-2 text-xs text-mist">Guest checkout</span>}</p>
            <p className="text-smoke"><a href={`mailto:${order.email}`} className="hover:text-bone">{order.email}</a> · {order.phone}</p>
            {order.notes && <p className="mt-3 rounded-xl bg-panel px-3 py-2 text-smoke">“{order.notes}”</p>}
            {order.paymentReference && <p className="mt-3 font-mono text-xs text-mist">Payment ref: {order.paymentReference}</p>}
          </div>
          <OrderSummary order={order} locale={s.locale} />
        </div>
        <div className="space-y-4">
          <OrderActions id={order.id} status={order.status} paymentStatus={order.paymentStatus} trackingNumber={order.trackingNumber} paymentMethod={order.paymentMethod} />
          <section className="rounded-2xl border border-line p-5">
            <h2 className="mb-4 text-sm font-medium">History</h2>
            <ol className="space-y-4 border-l border-line pl-4" data-testid="order-history">
              {order.events.map((e) => (
                <li key={e.id} className="relative text-sm">
                  <span className="absolute -left-[1.3rem] top-1.5 size-2 rounded-full bg-primary" />
                  <p>{e.message}</p>
                  <p className="text-xs text-mist">{dt(e.createdAt)}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </>
  );
}
