import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/payments/stripe";
import { expireUnpaid, markPaid } from "@/lib/orders";

/**
 * Stripe webhook. Configure in Stripe Dashboard → Developers → Webhooks with
 * endpoint {SITE_URL}/api/webhooks/stripe and these events:
 *   checkout.session.completed, checkout.session.async_payment_succeeded,
 *   checkout.session.async_payment_failed, checkout.session.expired
 */
export async function POST(req: NextRequest) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return NextResponse.json({ error: "Stripe is not configured" }, { status: 501 });

  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), signature, secret);
  } catch (e) {
    return NextResponse.json({ error: `Invalid signature: ${(e as Error).message}` }, { status: 400 });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const orderId = session.metadata?.orderId;
  if (!orderId) return NextResponse.json({ received: true });

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      if (session.payment_status === "paid") await markPaid(orderId, "stripe", String(session.payment_intent ?? session.id));
      break;
    case "checkout.session.async_payment_failed":
      await expireUnpaid(orderId, "payment failed");
      break;
    case "checkout.session.expired":
      await expireUnpaid(orderId, "checkout session expired");
      break;
  }
  return NextResponse.json({ received: true });
}
