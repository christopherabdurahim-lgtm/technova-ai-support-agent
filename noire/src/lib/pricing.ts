import type { ShippingMethod } from "@/db/schema";

export type Totals = { subtotal: number; shipping: number; tax: number; total: number };

/** Single source of truth for order maths, used by the cart UI and the server. */
export function computeTotals(opts: {
  subtotal: number;
  method: ShippingMethod | undefined;
  taxRate: number;
  taxIncluded: boolean;
}): Totals {
  const { subtotal, method, taxRate, taxIncluded } = opts;
  const shipping = !method ? 0 : method.freeOver !== null && subtotal >= method.freeOver ? 0 : method.price;
  const taxable = subtotal + shipping;
  // When prices include tax we report the tax share contained in the total.
  const tax = taxIncluded
    ? Math.round(taxable - taxable / (1 + taxRate / 100))
    : Math.round(taxable * (taxRate / 100));
  const total = taxIncluded ? taxable : taxable + tax;
  return { subtotal, shipping, tax, total };
}
