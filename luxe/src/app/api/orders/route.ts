import type { NextRequest } from "next/server";
import { bad, body, json, rateLimited, sameOrigin, str } from "@/lib/server/http";
import { createOrder, onlinePaymentAvailable, type CartLineInput } from "@/lib/server/orders";
import { getSession } from "@/lib/server/auth";
import { normalizeUzPhone } from "@/lib/format";
import { regions } from "@/lib/regions";
import type { Locale, PaymentMethod } from "@/lib/types";

const METHODS: PaymentMethod[] = ["cash", "card_on_delivery", "click", "payme", "uzum"];

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return bad("forbidden", 403);
  if (rateLimited(req, "order", 8)) return bad("rate_limited", 429);
  const b = await body<Record<string, any>>(req);
  if (!b) return bad("invalid_body");
  const phone = normalizeUzPhone(str(b.customer?.phone, 30));
  const name = str(b.customer?.name, 100);
  const email = str(b.customer?.email, 120);
  if (!phone || name.length < 2) return bad("invalid_customer");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("invalid_email");
  const delivery = b.delivery === "pickup" ? "pickup" : "courier";
  const address = { region: str(b.address?.region, 40), city: str(b.address?.city, 100), street: str(b.address?.street, 250), notes: str(b.address?.notes, 300) };
  if (delivery === "courier" && (!regions.some((r) => r.id === address.region) || !address.city || address.street.length < 4)) return bad("invalid_address");
  const paymentMethod = METHODS.includes(b.paymentMethod) ? (b.paymentMethod as PaymentMethod) : null;
  if (!paymentMethod || !onlinePaymentAvailable(paymentMethod) || paymentMethod === "uzum") return bad("payment_unavailable");
  const locale = (["en", "ru", "uz"].includes(b.locale) ? b.locale : "ru") as Locale;
  const session = await getSession();
  const r = await createOrder({ lines: b.lines as CartLineInput[], customer: { name, phone, email }, address, delivery, paymentMethod, promoCode: str(b.promoCode, 40) || null, locale, userId: session?.id ?? null });
  if ("error" in r) return bad(r.error!, 422);
  return json({ id: r.order.id, number: r.order.number, total: r.order.total }, 201);
}
