import type { NextRequest } from "next/server";
import { bad, body, json, rateLimited } from "@/lib/server/http";
import { priceCart, type CartLineInput } from "@/lib/server/orders";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "quote", 120)) return bad("rate_limited", 429);
  const b = await body<{ lines: CartLineInput[]; promoCode?: string; region?: string; delivery?: "courier" | "pickup" }>(req);
  if (!b) return bad("invalid_body");
  const r = await priceCart(b.lines, { promoCode: b.promoCode, regionId: b.region, delivery: b.delivery });
  if ("error" in r) return json({ error: r.error }, 200);
  const { subtotal, discount, deliveryFee, total, promoCode } = r;
  return json({ subtotal, discount, deliveryFee, total, promoCode });
}
