import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getOrderForViewer, markPaid } from "@/lib/orders";
import { getProvider } from "@/lib/payments";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/money";
import { OrderSummary, OrderTimeline } from "@/components/orders/order-summary";
import { ClearCart } from "@/components/checkout/clear-cart";

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } };

type Props = { searchParams: Promise<{ order?: string; token?: string; session_id?: string }> };

export default async function SuccessPage({ searchParams }: Props) {
  const { order: number, token, session_id } = await searchParams;
  if (!number) notFound();
  const [user, settings] = await Promise.all([getCurrentUser(), getSettings()]);
  let order = await getOrderForViewer(number, { token, userId: user?.id, isAdmin: user?.role === "admin" });
  if (!order) notFound();

  // Returning from the payment page: confirm with the provider in case the webhook hasn't arrived yet.
  if (order.paymentMethod === "card" && order.paymentStatus === "awaiting" && session_id && session_id === order.paymentReference) {
    const provider = getProvider(order.paymentProvider);
    if (provider && (await provider.getSessionStatus(session_id).catch(() => "unpaid")) === "paid") {
      await markPaid(order.id, provider.id, session_id);
      order = (await getOrderForViewer(number, { token, userId: user?.id, isAdmin: true }))!;
    }
  }

  const awaitingCard = order.paymentMethod === "card" && order.paymentStatus !== "paid";
  return (
    <div className="container-x pt-32 md:pt-40">
      <ClearCart />
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center gap-3 text-primary">
          {awaitingCard ? <Clock className="size-6" /> : <CheckCircle2 className="size-6" />}
          <span className="eyebrow !text-primary">Order {order.number}</span>
        </div>
        <h1 className="display mt-4 text-5xl md:text-8xl" data-testid="order-confirmed">
          {awaitingCard ? "Confirming payment…" : <>Merci, {order.customerName.split(" ")[0]}.</>}
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-smoke">
          {order.paymentMethod === "cod" && <>Your order is confirmed. You&rsquo;ll pay {formatMoney(order.total, order.currency, settings.locale)} to the courier on delivery. A confirmation has been recorded for {order.email}.</>}
          {order.paymentMethod === "bank_transfer" && <>Your order is reserved. Please complete the bank transfer below — we&rsquo;ll ship as soon as it arrives.</>}
          {order.paymentMethod === "card" && order.paymentStatus === "paid" && <>Your payment was received and your order is being prepared in our atelier.</>}
          {awaitingCard && <>We&rsquo;re waiting for the payment provider to confirm your payment. This page will show the confirmation once it arrives — you haven&rsquo;t been charged twice if you refresh.</>}
        </p>

        {order.paymentMethod === "bank_transfer" && order.paymentStatus !== "paid" && (
          <div className="mt-8 rounded-2xl border border-accent/30 bg-accent/5 p-6">
            <p className="eyebrow !text-accent">Bank transfer instructions</p>
            <p className="mt-3 text-sm leading-relaxed">{settings.bankTransferInstructions}</p>
            <p className="mt-3 text-sm">Amount: <span className="font-mono">{formatMoney(order.total, order.currency, settings.locale)}</span> · Reference: <span className="font-mono text-primary">{order.number}</span></p>
          </div>
        )}

        <div className="mt-12"><OrderTimeline status={order.status} /></div>
        <div className="mt-12"><OrderSummary order={order} locale={settings.locale} /></div>

        <div className="mt-12 flex flex-wrap gap-3">
          <Link href="/shop" className="btn btn-primary">Continue shopping</Link>
          {user ? <Link href={`/account/orders/${order.number}`} className="btn btn-ghost">View in my account</Link> : <Link href={`/register?email=${encodeURIComponent(order.email)}`} className="btn btn-ghost">Create an account for faster checkout</Link>}
        </div>
      </div>
    </div>
  );
}
