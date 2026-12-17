import "server-only";
import { and, desc, eq, gte, lt, lte, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, orderItems, orders, products, users, variants } from "@/db/schema";

const notCancelled = ne(orders.status, "cancelled");
const day = 86_400_000;

export async function getKpis(days: number) {
  const now = new Date();
  const from = new Date(now.getTime() - days * day);
  const prevFrom = new Date(now.getTime() - 2 * days * day);
  const window = async (a: Date, b: Date) => {
    const [r] = await db
      .select({
        revenue: sql<number>`coalesce(sum(${orders.total}), 0)::int`,
        count: sql<number>`count(*)::int`,
        customers: sql<number>`count(distinct lower(${orders.email}))::int`,
      })
      .from(orders)
      .where(and(notCancelled, gte(orders.createdAt, a), lt(orders.createdAt, b)));
    return r;
  };
  const [cur, prev] = await Promise.all([window(from, now), window(prevFrom, from)]);
  const pct = (a: number, b: number) => (b === 0 ? null : ((a - b) / b) * 100);
  const [{ pending }] = await db.select({ pending: sql<number>`count(*)::int` }).from(orders).where(sql`${orders.status} in ('pending','processing')`);
  const [{ totalCustomers }] = await db.select({ totalCustomers: sql<number>`count(*)::int` }).from(users).where(eq(users.role, "customer"));
  return {
    revenue: cur.revenue, revenueDelta: pct(cur.revenue, prev.revenue),
    orders: cur.count, ordersDelta: pct(cur.count, prev.count),
    aov: cur.count ? Math.round(cur.revenue / cur.count) : 0,
    aovDelta: pct(cur.count ? cur.revenue / cur.count : 0, prev.count ? prev.revenue / prev.count : 0),
    buyers: cur.customers, toFulfil: pending, totalCustomers,
  };
}

/** One row per day, zero-filled. */
export async function getRevenueSeries(days: number) {
  const rows = await db.execute<{ d: string; revenue: number; orders: number }>(sql`
    select to_char(g.d, 'YYYY-MM-DD') as d,
           coalesce(sum(o.total) filter (where o.status <> 'cancelled'), 0)::int as revenue,
           count(o.id) filter (where o.status <> 'cancelled')::int as orders
    from generate_series(current_date - ${days - 1}::int, current_date, interval '1 day') g(d)
    left join orders o on o.created_at >= g.d and o.created_at < g.d + interval '1 day'
    group by g.d order by g.d`);
  return [...rows];
}

export async function getOrdersByStatus() {
  return db.select({ status: orders.status, count: sql<number>`count(*)::int` }).from(orders).groupBy(orders.status);
}

export async function getTopProducts(days: number, limit = 5) {
  return db
    .select({
      name: orderItems.name, slug: orderItems.slug, image: sql<string | null>`max(${orderItems.image})`,
      units: sql<number>`sum(${orderItems.quantity})::int`, revenue: sql<number>`sum(${orderItems.quantity} * ${orderItems.unitPrice})::int`,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(and(notCancelled, gte(orders.createdAt, new Date(Date.now() - days * day))))
    .groupBy(orderItems.name, orderItems.slug)
    .orderBy(desc(sql`sum(${orderItems.quantity} * ${orderItems.unitPrice})`))
    .limit(limit);
}

export async function getSalesByCategory(days: number) {
  return db
    .select({ name: sql<string>`coalesce(${categories.name}, 'Uncategorised')`, revenue: sql<number>`sum(${orderItems.quantity} * ${orderItems.unitPrice})::int` })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .leftJoin(products, eq(products.id, orderItems.productId))
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .where(and(notCancelled, gte(orders.createdAt, new Date(Date.now() - days * day))))
    .groupBy(categories.name)
    .orderBy(desc(sql`sum(${orderItems.quantity} * ${orderItems.unitPrice})`));
}

export async function getPaymentSplit(days: number) {
  return db
    .select({ method: orders.paymentMethod, count: sql<number>`count(*)::int`, revenue: sql<number>`sum(${orders.total})::int` })
    .from(orders)
    .where(and(notCancelled, gte(orders.createdAt, new Date(Date.now() - days * day))))
    .groupBy(orders.paymentMethod);
}

export async function getTopCustomers(limit = 5) {
  return db
    .select({ name: sql<string>`max(${orders.customerName})`, email: sql<string>`lower(${orders.email})`, orders: sql<number>`count(*)::int`, spent: sql<number>`sum(${orders.total})::int` })
    .from(orders)
    .where(notCancelled)
    .groupBy(sql`lower(${orders.email})`)
    .orderBy(desc(sql`sum(${orders.total})`))
    .limit(limit);
}

export async function getLowStock(threshold = 3, limit = 8) {
  return db
    .select({ id: variants.id, sku: variants.sku, size: variants.size, color: variants.color, stock: variants.stock, productId: products.id, name: products.name })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(and(lte(variants.stock, threshold), ne(products.status, "archived")))
    .orderBy(variants.stock, products.name)
    .limit(limit);
}

export async function getRecentOrders(limit = 6) {
  return db
    .select({ id: orders.id, number: orders.number, customerName: orders.customerName, total: orders.total, currency: orders.currency, status: orders.status, paymentStatus: orders.paymentStatus, createdAt: orders.createdAt })
    .from(orders)
    .orderBy(desc(orders.createdAt))
    .limit(limit);
}
