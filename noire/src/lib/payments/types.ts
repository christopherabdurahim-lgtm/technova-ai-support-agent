import type { Order, OrderItem } from "@/db/schema";

export type CheckoutSessionResult = { url: string; reference: string };

/**
 * A card/online payment provider. Stripe is implemented; adding another
 * provider (Adyen, PayPal, Mollie…) means implementing this interface and
 * registering it in ./index.ts — checkout code does not change.
 */
export interface PaymentProvider {
  id: string;
  label: string;
  isConfigured(): boolean;
  createCheckoutSession(order: Order, items: OrderItem[], opts: { successUrl: string; cancelUrl: string }): Promise<CheckoutSessionResult>;
  /** Returns "paid" | "unpaid" | "expired" for a provider reference (used on the return page). */
  getSessionStatus(reference: string): Promise<"paid" | "unpaid" | "expired">;
}
