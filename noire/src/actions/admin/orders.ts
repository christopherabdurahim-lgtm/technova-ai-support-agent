"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { orderEvents, orders } from "@/db/schema";
import { assertAdmin } from "@/lib/auth";
import { markPaid, releaseStock } from "@/lib/orders";
import { STATUS_LABEL_TEXT, PAYMENT_LABEL_TEXT } from "@/lib/order-labels";

type Result = { ok: boolean; message: string };

const ORDER_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"] as const;
const PAYMENT_STATUSES = ["unpaid", "awaiting", "paid", "failed", "refunded"] as const;

const updateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(ORDER_STATUSES),
  paymentStatus: z.enum(PAYMENT_STATUSES),
  trackingNumber: z.string().trim().max(120).default(""),
});

export async function updateOrder(raw: z.input<typeof updateSchema>): Promise<Result> {
  const admin = await assertAdmin();
  const parsed = updateSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const u = parsed.data;
  const order = await db.query.orders.findFirst({ where: eq(orders.id, u.id) });
  if (!order) return { ok: false, message: "Order not found." };
  if (order.status === "cancelled" && u.status !== "cancelled") {
    return { ok: false, message: "Cancelled orders cannot be reopened — their stock has already been returned. Ask the customer to place a new order." };
  }

  const events: string[] = [];
  const by = ` by ${admin.name || admin.email}`;
  if (u.status !== order.status) events.push(`Status changed to “${STATUS_LABEL_TEXT[u.status]}”${by}`);
  if (u.paymentStatus !== order.paymentStatus && u.paymentStatus !== "paid") events.push(`Payment marked “${PAYMENT_LABEL_TEXT[u.paymentStatus]}”${by}`);
  if ((u.trackingNumber || null) !== order.trackingNumber) events.push(u.trackingNumber ? `Tracking number set: ${u.trackingNumber}` : "Tracking number removed");

  await db.transaction(async (tx) => {
    await tx.update(orders).set({
      status: u.status,
      paymentStatus: u.paymentStatus === "paid" ? order.paymentStatus : u.paymentStatus,
      trackingNumber: u.trackingNumber || null,
      updatedAt: new Date(),
    }).where(eq(orders.id, u.id));
    if (events.length) await tx.insert(orderEvents).values(events.map((message) => ({ orderId: u.id, message })));
  });
  if (u.paymentStatus === "paid" && order.paymentStatus !== "paid") {
    // Manual confirmation (cash on delivery received, bank transfer reconciled…).
    await markPaid(u.id, "manual", `confirmed${by}`);
    if (u.status !== order.status) await db.update(orders).set({ status: u.status }).where(eq(orders.id, u.id));
  }
  if (u.status === "cancelled" && order.status !== "cancelled") await releaseStock(u.id, "order cancelled by admin");

  revalidatePath(`/admin/orders/${u.id}`);
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  return { ok: true, message: events.length || u.paymentStatus !== order.paymentStatus ? "Order updated." : "Nothing changed." };
}

export async function addOrderNote(id: string, note: string): Promise<Result> {
  const admin = await assertAdmin();
  const text = note.trim();
  if (!z.string().uuid().safeParse(id).success) return { ok: false, message: "Invalid order." };
  if (text.length < 2 || text.length > 1000) return { ok: false, message: "Notes must be 2–1000 characters." };
  await db.insert(orderEvents).values({ orderId: id, message: `Note (${admin.name || admin.email}): ${text}` });
  revalidatePath(`/admin/orders/${id}`);
  return { ok: true, message: "Note added." };
}
