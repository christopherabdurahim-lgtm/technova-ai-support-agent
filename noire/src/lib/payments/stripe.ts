import "server-only";
import Stripe from "stripe";
import type { PaymentProvider } from "./types";
import { siteUrl } from "@/lib/utils";

let client: Stripe | null = null;
export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  client ??= new Stripe(key, { appInfo: { name: "NOIRE storefront" } });
  return client;
}

export const stripeProvider: PaymentProvider = {
  id: "stripe",
  label: "Card (Stripe)",
  isConfigured: () => Boolean(process.env.STRIPE_SECRET_KEY),

  async createCheckoutSession(order, items, { successUrl, cancelUrl }) {
    const stripe = getStripe();
    if (!stripe) throw new Error("Stripe is not configured");
    const currency = order.currency.toLowerCase();
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = items.map((i) => ({
      quantity: i.quantity,
      price_data: {
        currency,
        unit_amount: i.unitPrice,
        product_data: {
          name: i.name,
          description: `${i.color} · ${i.size}`,
          images: i.image ? [i.image.startsWith("http") ? i.image : siteUrl(i.image)] : undefined,
          metadata: { sku: i.sku },
        },
      },
    }));
    if (order.shippingTotal > 0)
      lineItems.push({ quantity: 1, price_data: { currency, unit_amount: order.shippingTotal, product_data: { name: `Shipping — ${order.shippingLabel}` } } });
    // When prices exclude tax, the tax we calculated is charged as its own line.
    const itemsAndShipping = items.reduce((a, i) => a + i.unitPrice * i.quantity, 0) + order.shippingTotal;
    if (order.total > itemsAndShipping)
      lineItems.push({ quantity: 1, price_data: { currency, unit_amount: order.total - itemsAndShipping, product_data: { name: "Tax" } } });

    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        customer_email: order.email,
        client_reference_id: order.id,
        line_items: lineItems,
        metadata: { orderId: order.id, orderNumber: order.number },
        payment_intent_data: { metadata: { orderId: order.id, orderNumber: order.number } },
        success_url: `${successUrl}${successUrl.includes("?") ? "&" : "?"}session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: cancelUrl,
        expires_at: Math.floor(Date.now() / 1000) + 60 * 30, // stock is held for 30 minutes
      },
      { idempotencyKey: `order-${order.id}` },
    );
    if (!session.url) throw new Error("Stripe did not return a checkout URL");
    return { url: session.url, reference: session.id };
  },

  async getSessionStatus(reference) {
    const stripe = getStripe();
    if (!stripe) return "unpaid";
    const s = await stripe.checkout.sessions.retrieve(reference);
    if (s.payment_status === "paid" || s.payment_status === "no_payment_required") return "paid";
    if (s.status === "expired") return "expired";
    return "unpaid";
  },
};
