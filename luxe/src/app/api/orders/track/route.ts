import type { NextRequest } from "next/server";
import { bad, body, json, rateLimited, str } from "@/lib/server/http";
import { db } from "@/lib/server/db";
import { normalizeUzPhone } from "@/lib/format";

/** Order lookup requires both the order number and the phone used at checkout. */
export async function POST(req: NextRequest) {
  if (rateLimited(req, "track", 10)) return bad("rate_limited", 429);
  const b = await body(req);
  const number = str(b?.number, 40).toUpperCase();
  const phone = normalizeUzPhone(str(b?.phone, 30));
  if (!number || !phone) return bad("not_found", 404);
  const order = (await db.list("orders")).find((o) => o.number === number && o.customer.phone === phone);
  if (!order) return bad("not_found", 404);
  const { payment: _p, userId: _u, ...safe } = order;
  return json({ ...safe, customer: { name: order.customer.name.split(" ")[0], phone: "", email: "" }, address: { region: order.address.region, city: order.address.city, street: "", notes: "" } });
}
