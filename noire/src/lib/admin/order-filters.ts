import "server-only";
import { and, eq, ilike, or, type SQL } from "drizzle-orm";
import { orders } from "@/db/schema";

export const ORDER_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"] as const;
export const PAYMENT_STATUSES = ["unpaid", "awaiting", "paid", "failed", "refunded"] as const;
export type OrderSP = { q?: string; status?: string; payment?: string; page?: string };

/** Shared by the orders list and the CSV export so both see the same rows. */
export function orderFilters(sp: OrderSP) {
  const where: SQL[] = [];
  if (sp.q) where.push(or(ilike(orders.number, `%${sp.q}%`), ilike(orders.email, `%${sp.q}%`), ilike(orders.customerName, `%${sp.q}%`))!);
  if (sp.status && (ORDER_STATUSES as readonly string[]).includes(sp.status)) where.push(eq(orders.status, sp.status as (typeof ORDER_STATUSES)[number]));
  if (sp.payment && (PAYMENT_STATUSES as readonly string[]).includes(sp.payment)) where.push(eq(orders.paymentStatus, sp.payment as (typeof PAYMENT_STATUSES)[number]));
  return where.length ? and(...where) : undefined;
}
