import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/orders/order-summary";

type Row = { id: string; number: string; status: string; paymentStatus: string; total: number; currency: string; createdAt: Date; itemCount: number; images: string[] };

export function OrderList({ orders, locale }: { orders: Row[]; locale: string }) {
  if (!orders.length)
    return (
      <div className="rounded-3xl border border-dashed border-line p-12 text-center">
        <p className="font-display text-3xl">No orders yet</p>
        <p className="mt-2 text-sm text-smoke">When you place an order it will appear here.</p>
        <Link href="/shop" className="btn btn-primary mt-6">Start shopping</Link>
      </div>
    );
  return (
    <ul className="space-y-3">
      {orders.map((o) => (
        <li key={o.id}>
          <Link href={`/account/orders/${o.number}`} className="group flex flex-wrap items-center gap-4 rounded-2xl border border-line p-4 transition hover:border-bone/40 md:flex-nowrap md:gap-6 md:p-5" data-testid="account-order">
            <div className="flex -space-x-4">
              {o.images.slice(0, 3).map((src, i) => (
                <div key={i} className="relative aspect-[4/5] w-12 overflow-hidden rounded-lg border-2 border-ink bg-panel"><Image src={src} alt="" fill sizes="48px" className="object-cover" /></div>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-sm">{o.number}</p>
              <p className="text-xs text-smoke">{formatDate(o.createdAt, locale)} · {o.itemCount} {o.itemCount === 1 ? "item" : "items"}</p>
            </div>
            <StatusBadge status={o.status} />
            <p className="w-24 text-right font-mono text-sm">{formatMoney(o.total, o.currency, locale)}</p>
            <ArrowUpRight className="size-4 text-smoke transition group-hover:rotate-45 group-hover:text-bone" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
