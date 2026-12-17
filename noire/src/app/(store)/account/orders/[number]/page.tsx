import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getOrderForViewer } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { formatDate } from "@/lib/utils";
import { OrderSummary, OrderTimeline, StatusBadge } from "@/components/orders/order-summary";

export const metadata: Metadata = { title: "Order details", robots: { index: false } };

export default async function OrderDetailPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const user = await requireUser(`/account/orders/${number}`);
  const [order, settings] = await Promise.all([getOrderForViewer(number, { userId: user.id }), getSettings()]);
  if (!order) notFound();
  return (
    <div>
      <Link href="/account/orders" className="inline-flex items-center gap-2 text-sm text-smoke hover:text-bone"><ArrowLeft className="size-4" /> All orders</Link>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <h2 className="font-mono text-2xl">{order.number}</h2>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-1 text-sm text-smoke">Placed {formatDate(order.createdAt, settings.locale, { dateStyle: "long" })}</p>
      <div className="mt-8"><OrderTimeline status={order.status} /></div>
      <div className="mt-10"><OrderSummary order={order} locale={settings.locale} /></div>
      {order.events.length > 0 && (
        <div className="mt-10">
          <p className="eyebrow mb-4">History</p>
          <ol className="space-y-3 border-l border-line pl-5 text-sm">
            {order.events.map((e) => (
              <li key={e.id}><span className="text-smoke">{formatDate(e.createdAt, settings.locale, { dateStyle: "medium", timeStyle: "short" })}</span> — {e.message}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
