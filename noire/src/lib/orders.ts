import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderEvents, orderItems, orders, products, variants, type Order, type StoreSettings } from "@/db/schema";
import { computeTotals } from "@/lib/pricing";
import { generateOrderNumber, generateToken } from "@/lib/ids";

export class CheckoutError extends Error {}

export type PlaceOrderInput = {
  userId: string | null;
  email: string;
  customerName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  postalCode: string;
  country: string;
  notes?: string | null;
  shippingMethod: string;
  paymentMethod: "card" | "cod" | "bank_transfer";
  items: { variantId: string; quantity: number }[];
};

/**
 * Creates an order atomically: prices come from the database (never the
 * client), stock is decremented with a conditional UPDATE so two shoppers can
 * never buy the same last unit, and totals use the shared pricing function.
 */
export async function placeOrder(input: PlaceOrderInput, settings: StoreSettings) {
  const method = settings.shippingMethods.find((m) => m.id === input.shippingMethod);
  if (!method) throw new CheckoutError("Please choose a delivery method.");
  if (!settings.shippingCountries.includes(input.country)) throw new CheckoutError(`We don't ship to ${input.country} yet.`);

  const merged = new Map<string, number>();
  for (const i of input.items) merged.set(i.variantId, (merged.get(i.variantId) ?? 0) + i.quantity);
  if (merged.size === 0) throw new CheckoutError("Your bag is empty.");

  return db.transaction(async (tx) => {
    const rows = await tx
      .select({
        variantId: variants.id, sku: variants.sku, size: variants.size, color: variants.color, stock: variants.stock,
        productId: products.id, name: products.name, slug: products.slug, images: products.images, price: products.price, status: products.status,
      })
      .from(variants)
      .innerJoin(products, eq(products.id, variants.productId))
      .where(inArray(variants.id, [...merged.keys()]))
      .for("update", { of: variants });

    const lines = [...merged].map(([variantId, quantity]) => {
      const r = rows.find((x) => x.variantId === variantId);
      if (!r || r.status !== "active") throw new CheckoutError("One of the pieces in your bag is no longer available.");
      if (r.stock < quantity)
        throw new CheckoutError(r.stock === 0 ? `${r.name} (${r.size}) has just sold out.` : `Only ${r.stock} of ${r.name} (${r.size}) left.`);
      return { ...r, quantity };
    });

    for (const l of lines) {
      const updated = await tx
        .update(variants)
        .set({ stock: sql`${variants.stock} - ${l.quantity}` })
        .where(and(eq(variants.id, l.variantId), sql`${variants.stock} >= ${l.quantity}`))
        .returning({ id: variants.id });
      if (!updated.length) throw new CheckoutError(`${l.name} (${l.size}) has just sold out.`);
    }

    const subtotal = lines.reduce((a, l) => a + l.price * l.quantity, 0);
    const t = computeTotals({ subtotal, method, taxRate: settings.taxRate, taxIncluded: settings.taxIncluded });

    const [order] = await tx
      .insert(orders)
      .values({
        number: generateOrderNumber(),
        accessToken: generateToken(),
        userId: input.userId,
        email: input.email,
        customerName: input.customerName,
        phone: input.phone,
        addressLine1: input.addressLine1,
        addressLine2: input.addressLine2 || null,
        city: input.city,
        postalCode: input.postalCode,
        country: input.country,
        notes: input.notes || null,
        shippingMethod: method.id,
        shippingLabel: method.label,
        currency: settings.currency,
        subtotal: t.subtotal,
        shippingTotal: t.shipping,
        taxTotal: t.tax,
        total: t.total,
        status: "pending",
        paymentStatus: input.paymentMethod === "card" ? "awaiting" : "unpaid",
        paymentMethod: input.paymentMethod,
      })
      .returning();

    const items = await tx
      .insert(orderItems)
      .values(
        lines.map((l) => ({
          orderId: order.id, productId: l.productId, variantId: l.variantId, name: l.name, slug: l.slug,
          image: l.images[0] ?? null, size: l.size, color: l.color, sku: l.sku, unitPrice: l.price, quantity: l.quantity,
        })),
      )
      .returning();

    const label = { card: "card payment (awaiting confirmation)", cod: "pay on delivery", bank_transfer: "bank transfer" }[input.paymentMethod];
    await tx.insert(orderEvents).values({ orderId: order.id, message: `Order placed — ${label}` });
    return { order, items };
  });
}

/** Return reserved stock for a cancelled/expired order (idempotent). */
export async function releaseStock(orderId: string, reason: string) {
  await db.transaction(async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!o || o.stockReleased) return;
    const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
    for (const i of items) {
      if (i.variantId) await tx.update(variants).set({ stock: sql`${variants.stock} + ${i.quantity}` }).where(eq(variants.id, i.variantId));
    }
    await tx.update(orders).set({ stockReleased: true, updatedAt: new Date() }).where(eq(orders.id, orderId));
    await tx.insert(orderEvents).values({ orderId, message: `Stock returned to inventory (${reason})` });
  });
}

export async function markPaid(orderId: string, provider: string, reference: string) {
  const res = await db
    .update(orders)
    .set({ paymentStatus: "paid", paymentProvider: provider, paymentReference: reference, status: sql`case when ${orders.status} = 'pending' then 'processing'::order_status else ${orders.status} end`, updatedAt: new Date() })
    .where(and(eq(orders.id, orderId), sql`${orders.paymentStatus} <> 'paid'`))
    .returning({ id: orders.id });
  if (res.length) await db.insert(orderEvents).values({ orderId, message: `Payment confirmed by ${provider} (${reference})` });
  return res.length > 0;
}

export async function expireUnpaid(orderId: string, reason: string) {
  const res = await db
    .update(orders)
    .set({ status: "cancelled", paymentStatus: "failed", updatedAt: new Date() })
    .where(and(eq(orders.id, orderId), sql`${orders.paymentStatus} in ('awaiting', 'unpaid')`, sql`${orders.status} = 'pending'`))
    .returning({ id: orders.id });
  if (res.length) {
    await db.insert(orderEvents).values({ orderId, message: `Order cancelled — ${reason}` });
    await releaseStock(orderId, reason);
  }
}

export async function getOrderForViewer(number: string, opts: { token?: string | null; userId?: string | null; isAdmin?: boolean }) {
  const order = await db.query.orders.findFirst({
    where: eq(orders.number, number),
    with: { items: true, events: { orderBy: (e, { asc }) => [asc(e.createdAt)] } },
  });
  if (!order) return null;
  const allowed =
    opts.isAdmin ||
    (opts.userId && order.userId === opts.userId) ||
    (opts.token && opts.token.length > 10 && safeEqual(opts.token, order.accessToken));
  return allowed ? order : null;
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export type OrderWithItems = NonNullable<Awaited<ReturnType<typeof getOrderForViewer>>>;
export type { Order };
