import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { addresses, orders } from "@/db/schema";

export async function getUserOrders(userId: string, limit = 50) {
  return db
    .select({
      id: orders.id, number: orders.number, status: orders.status, paymentStatus: orders.paymentStatus,
      total: orders.total, currency: orders.currency, createdAt: orders.createdAt,
      itemCount: sql<number>`(select coalesce(sum(oi.quantity),0) from order_items oi where oi.order_id = "orders"."id")::int`,
      images: sql<string[]>`(select coalesce(array_agg(oi.image) filter (where oi.image is not null), '{}') from (select image from order_items where order_id = "orders"."id" limit 3) oi)`,
    })
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt))
    .limit(limit);
}

export async function getUserStats(userId: string) {
  const [s] = await db
    .select({
      count: sql<number>`count(*)::int`,
      spent: sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.status} <> 'cancelled'), 0)::int`,
    })
    .from(orders)
    .where(eq(orders.userId, userId));
  return s;
}

export async function getDefaultAddress(userId: string) {
  return db.query.addresses.findFirst({ where: eq(addresses.userId, userId), orderBy: [desc(addresses.isDefault)] });
}

