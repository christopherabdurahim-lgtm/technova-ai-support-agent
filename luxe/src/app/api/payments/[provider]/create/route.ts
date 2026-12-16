import type { NextRequest } from "next/server";
import { bad, body, json, str } from "@/lib/server/http";
import { db } from "@/lib/server/db";
import { onlinePaymentAvailable } from "@/lib/server/orders";
import { checkoutUrl } from "@/lib/server/payments";

/** Returns the provider's hosted checkout URL. It never changes payment state. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  if (provider === "uzum") return bad("uzum_not_implemented", 501);
  if (!["click", "payme"].includes(provider) || !onlinePaymentAvailable(provider as "click" | "payme")) return bad("provider_unavailable", 503);
  const o = await db.get("orders", str((await body(req))?.orderId, 40));
  if (!o || o.paymentMethod !== provider || o.paymentStatus === "paid") return bad("invalid_order", 404);
  const url = checkoutUrl(provider, o);
  return url ? json({ url }) : bad("provider_unavailable", 503);
}
