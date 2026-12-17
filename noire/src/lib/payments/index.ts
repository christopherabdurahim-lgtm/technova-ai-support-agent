import "server-only";
import { stripeProvider } from "./stripe";
import type { PaymentProvider } from "./types";

const providers: Record<string, PaymentProvider> = { stripe: stripeProvider };

/** The provider used for card payments, or null when none is configured. */
export function cardProvider(): PaymentProvider | null {
  return Object.values(providers).find((p) => p.isConfigured()) ?? null;
}
export function getProvider(id: string | null | undefined) {
  return id ? providers[id] ?? null : null;
}
