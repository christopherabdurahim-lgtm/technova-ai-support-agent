import Image from "next/image";
import Link from "next/link";
import type { OrderWithItems } from "@/lib/orders";
import { formatMoney } from "@/lib/money";
import { formatDate, cn } from "@/lib/utils";

import { PAYMENT_LABEL_TEXT, STATUS_LABEL_TEXT } from "@/lib/order-labels";

export const STATUS_LABEL = STATUS_LABEL_TEXT;
export const PAYMENT_LABEL = PAYMENT_LABEL_TEXT;
export const METHOD_LABEL: Record<string, string> = { card: "Card", cod: "Pay on delivery", bank_transfer: "Bank transfer" };

export function StatusBadge({ status, kind = "order" }: { status: string; kind?: "order" | "payment" }) {
  const tone =
    status === "delivered" || status === "paid" ? "bg-emerald-400/15 text-emerald-300"
    : status === "cancelled" || status === "failed" ? "bg-red-400/15 text-red-300"
    : status === "shipped" ? "bg-primary/20 text-primary"
    : status === "refunded" ? "bg-bone/10 text-smoke"
    : "bg-accent/15 text-accent";
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[0.62rem] uppercase tracking-[0.12em]", tone)}>
      <span className="size-1.5 rounded-full bg-current" />
      {kind === "order" ? STATUS_LABEL[status] ?? status : PAYMENT_LABEL[status] ?? status}
    </span>
  );
}

const STEPS = ["pending", "processing", "shipped", "delivered"] as const;

export function OrderTimeline({ status }: { status: string }) {
  if (status === "cancelled") return <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-200">This order was cancelled.</p>;
  const idx = STEPS.indexOf(status as (typeof STEPS)[number]);
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Order progress">
      {STEPS.map((s, i) => (
        <li key={s} className="flex flex-col gap-2">
          <span className={cn("h-1 rounded-full", i <= idx ? "bg-gradient-to-r from-primary to-accent" : "bg-line")} />
          <span className={cn("text-[0.7rem] uppercase tracking-[0.12em]", i <= idx ? "text-bone" : "text-mist")} aria-current={i === idx ? "step" : undefined}>{STATUS_LABEL[s]}</span>
        </li>
      ))}
    </ol>
  );
}

export function OrderSummary({ order, locale }: { order: OrderWithItems; locale: string }) {
  const m = (n: number) => formatMoney(n, order.currency, locale);
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
      <div>
        <ul className="divide-y divide-line border-y border-line">
          {order.items.map((i) => (
            <li key={i.id} className="flex items-center gap-4 py-4">
              <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-xl bg-panel">
                {i.image && <Image src={i.image} alt="" fill sizes="64px" className="object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/product/${i.slug}`} className="block truncate hover:text-primary">{i.name}</Link>
                <p className="text-xs text-smoke">{i.color} · {i.size} · Qty {i.quantity}</p>
                <p className="font-mono text-[0.65rem] text-mist">{i.sku}</p>
              </div>
              <p className="font-mono text-sm">{m(i.unitPrice * i.quantity)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-6 space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-smoke">Subtotal</dt><dd className="font-mono">{m(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-smoke">Shipping · {order.shippingLabel}</dt><dd className="font-mono">{order.shippingTotal ? m(order.shippingTotal) : "Free"}</dd></div>
          <div className="flex justify-between"><dt className="text-smoke">Tax</dt><dd className="font-mono">{m(order.taxTotal)}</dd></div>
          <div className="flex items-baseline justify-between border-t border-line pt-3"><dt className="eyebrow !text-bone">Total</dt><dd className="font-display text-3xl">{m(order.total)}</dd></div>
        </dl>
      </div>
      <div className="space-y-6 text-sm">
        <div className="rounded-2xl border border-line p-5">
          <p className="eyebrow mb-3">Delivery to</p>
          <p>{order.customerName}</p>
          <p className="text-smoke">{order.addressLine1}{order.addressLine2 ? `, ${order.addressLine2}` : ""}</p>
          <p className="text-smoke">{order.postalCode} {order.city}, {order.country}</p>
          <p className="mt-2 text-smoke">{order.phone}</p>
          {order.trackingNumber && <p className="mt-3">Tracking: <span className="font-mono text-primary">{order.trackingNumber}</span></p>}
        </div>
        <div className="rounded-2xl border border-line p-5">
          <p className="eyebrow mb-3">Payment</p>
          <div className="flex items-center justify-between">
            <span>{METHOD_LABEL[order.paymentMethod]}</span>
            <StatusBadge status={order.paymentStatus} kind="payment" />
          </div>
          <p className="mt-3 text-xs text-mist">Placed {formatDate(order.createdAt, locale, { dateStyle: "long", timeStyle: "short" })}</p>
        </div>
      </div>
    </div>
  );
}
