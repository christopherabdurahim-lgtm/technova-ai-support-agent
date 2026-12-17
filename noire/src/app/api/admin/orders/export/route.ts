import { desc } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { orderFilters } from "@/lib/admin/order-filters";

const cell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  // Quote everything; neutralise spreadsheet formula injection.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return new Response("Not authorised", { status: 401 });
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const rows = await db.select().from(orders).where(orderFilters(sp)).orderBy(desc(orders.createdAt)).limit(10000);
  const head = ["number", "created_at", "customer", "email", "phone", "country", "status", "payment_status", "payment_method", "shipping", "currency", "subtotal", "shipping_total", "tax_total", "total", "tracking"];
  const lines = rows.map((o) => [
    o.number, o.createdAt.toISOString(), o.customerName, o.email, o.phone, o.country, o.status, o.paymentStatus, o.paymentMethod, o.shippingLabel,
    o.currency, (o.subtotal / 100).toFixed(2), (o.shippingTotal / 100).toFixed(2), (o.taxTotal / 100).toFixed(2), (o.total / 100).toFixed(2), o.trackingNumber,
  ].map(cell).join(","));
  return new Response([head.join(","), ...lines].join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="orders-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" },
  });
}
