"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { useI18n } from "./providers";
import { IconCheck } from "./icons";
import { cn } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";

const FLOW: OrderStatus[] = ["new", "confirmed", "processing", "shipped", "delivered"];

export function OrderTimeline({ order }: { order: Order }) {
  const { t } = useI18n();
  const idx = FLOW.indexOf(order.status);
  if (order.status === "cancelled") return <p className="font-display text-2xl text-red-300">{t.status.cancelled}</p>;
  return (
    <ol className="grid grid-cols-5 gap-2">
      {FLOW.map((s, i) => (
        <li key={s} className="flex flex-col items-center gap-3 text-center">
          <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2 + i * 0.12 }} className={cn("grid h-9 w-9 place-items-center rounded-full border", i <= idx ? "border-gold bg-gold text-ink" : "border-ivory/20 text-ivory/30")}>
            {i <= idx ? <IconCheck width={16} /> : i + 1}
          </motion.span>
          <span className={cn("text-[10px] tracking-[0.12em] uppercase", i <= idx ? "text-ivory" : "text-ivory/35")}>{t.status[s]}</span>
        </li>
      ))}
    </ol>
  );
}

export function OrderView({ order, fresh = false }: { order: Order; fresh?: boolean }) {
  const { t, price } = useI18n();
  return (
    <div className="mx-auto max-w-4xl px-6 pt-36 pb-28 md:pt-44">
      {fresh && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1 }} className="mb-14 text-center">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.3 }} className="mx-auto mb-8 grid h-20 w-20 place-items-center rounded-full border border-gold text-gold"><IconCheck width={36} height={36} /></motion.div>
          <h1 className="font-display text-[clamp(2.6rem,6vw,5rem)] leading-none">{t.order.thanks}</h1>
          <p className="mx-auto mt-6 max-w-lg text-ivory/60">{t.order.received} {t.order.next}</p>
        </motion.div>
      )}
      <div className="border border-gold/20 bg-coal/70 p-6 md:p-10">
        <div className="mb-10 grid gap-6 sm:grid-cols-3">
          <div><p className="label text-ivory/50">{t.order.number}</p><p className="font-display mt-1 text-2xl" data-testid="order-number">{order.number}</p></div>
          <div><p className="label text-ivory/50">{t.order.status}</p><p className="mt-2 text-sm text-gold">{t.status[order.status]}</p></div>
          <div><p className="label text-ivory/50">{t.order.payment}</p><p className="mt-2 text-sm">{t.status[order.paymentStatus]}</p></div>
        </div>
        <OrderTimeline order={order} />
        <ul className="mt-10 divide-y divide-ivory/10 border-t border-ivory/10">
          {order.items.map((i, k) => (
            <li key={k} className="flex justify-between gap-4 py-4 text-sm">
              <span>{i.kind === "giftcard" ? `${t.cart.giftcard}${i.meta?.recipient ? ` — ${i.meta.recipient}` : ""}` : <Link href={`/product/${i.slug}`} className="hover:text-gold">{i.brand} {i.name} · {i.ml} {t.common.ml}</Link>} × {i.qty}</span>
              <span className="tabular-nums">{price(i.unitPrice * i.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-ivory/10 pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-ivory/55">{t.cart.subtotal}</dt><dd className="tabular-nums">{price(order.subtotal)}</dd></div>
          {order.discount > 0 && <div className="flex justify-between text-gold"><dt>{t.checkout.discount} ({order.promoCode})</dt><dd>−{price(order.discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-ivory/55">{t.checkout.deliveryFee}</dt><dd>{order.deliveryFee ? price(order.deliveryFee) : t.checkout.free}</dd></div>
          <div className="flex justify-between pt-2"><dt className="label">{t.checkout.total}</dt><dd className="font-display text-3xl tabular-nums">{price(order.total)}</dd></div>
        </dl>
      </div>
      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <Link href="/collection" className="btn btn-ghost">{t.cart.continue}</Link>
        <Link href={`/track?number=${order.number}`} className="btn btn-gold">{t.order.track}</Link>
      </div>
    </div>
  );
}
