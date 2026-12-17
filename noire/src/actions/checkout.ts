"use server";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { addresses, orders } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { CheckoutError, expireUnpaid, placeOrder } from "@/lib/orders";
import { cardProvider } from "@/lib/payments";
import { rateLimit } from "@/lib/rate-limit";
import { siteUrl } from "@/lib/utils";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  customerName: z.string().trim().min(2, "Enter your full name").max(120),
  phone: z.string().trim().min(6, "Enter a phone number for the courier").max(30).regex(/^[+0-9 ().-]+$/, "Use digits, spaces and + only"),
  addressLine1: z.string().trim().min(3, "Enter your street address").max(200),
  addressLine2: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().min(2, "Enter your city").max(100),
  postalCode: z.string().trim().min(2, "Enter your postal code").max(20),
  country: z.string().trim().min(2, "Choose a country"),
  notes: z.string().trim().max(500).optional().nullable(),
  shippingMethod: z.string().min(1, "Choose a delivery method"),
  paymentMethod: z.enum(["card", "cod", "bank_transfer"], { message: "Choose a payment method" }),
  saveAddress: z.boolean().optional(),
  items: z.array(z.object({ variantId: z.string().uuid(), quantity: z.number().int().min(1).max(10) })).min(1, "Your bag is empty").max(50),
});

export type CheckoutInput = z.infer<typeof schema>;
export type CheckoutResult =
  | { ok: true; redirectUrl: string; orderNumber: string }
  | { ok: false; message: string; errors?: Record<string, string> };

export async function submitCheckout(raw: CheckoutInput): Promise<CheckoutResult> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`checkout:${ip}`, 10, 10 * 60_000).ok) return { ok: false, message: "Too many attempts. Please wait a few minutes." };

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { ok: false, message: "Please check the highlighted fields.", errors };
  }
  const input = parsed.data;
  const [settings, user] = await Promise.all([getSettings(), getCurrentUser()]);

  // Payment method must be enabled — and card needs a real provider.
  const provider = cardProvider();
  if (input.paymentMethod === "card" && (!settings.paymentMethods.card || !provider))
    return { ok: false, message: "Card payments are not available yet. Please choose another payment method." };
  if (input.paymentMethod === "cod" && !settings.paymentMethods.cod) return { ok: false, message: "Pay on delivery is not available." };
  if (input.paymentMethod === "bank_transfer" && !settings.paymentMethods.bankTransfer) return { ok: false, message: "Bank transfer is not available." };

  let placed;
  try {
    placed = await placeOrder({ ...input, userId: user?.id ?? null }, settings);
  } catch (e) {
    if (e instanceof CheckoutError) return { ok: false, message: e.message };
    console.error("[checkout] failed to place order", e);
    return { ok: false, message: "We couldn't place your order. Nothing was charged — please try again." };
  }
  const { order, items } = placed;

  if (user && input.saveAddress) {
    // One saved address per customer: the latest one replaces the previous.
    await db.delete(addresses).where(eq(addresses.userId, user.id));
    await db.insert(addresses).values({
      userId: user.id, line1: input.addressLine1, line2: input.addressLine2 || null, city: input.city,
      postalCode: input.postalCode, country: input.country, isDefault: true,
    });
  }

  const successUrl = siteUrl(`/checkout/success?order=${order.number}&token=${order.accessToken}`);
  if (input.paymentMethod === "card" && provider) {
    try {
      const session = await provider.createCheckoutSession(order, items, { successUrl, cancelUrl: siteUrl(`/checkout?cancelled=${order.number}`) });
      await db.update(orders).set({ paymentProvider: provider.id, paymentReference: session.reference }).where(eq(orders.id, order.id));
      return { ok: true, redirectUrl: session.url, orderNumber: order.number };
    } catch (e) {
      console.error("[checkout] payment session failed", e);
      await expireUnpaid(order.id, "payment session could not be created");
      return { ok: false, message: "The payment provider is unavailable right now. Nothing was charged — please try again or choose another method." };
    }
  }
  return { ok: true, redirectUrl: successUrl, orderNumber: order.number };
}
