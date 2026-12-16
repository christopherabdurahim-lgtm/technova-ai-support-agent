import "server-only";
import { db, newId } from "./db";
import { FREE_DELIVERY_THRESHOLD, GIFT_CARD_AMOUNTS, regions } from "@/lib/regions";
import { formatUZS } from "@/lib/format";
import type { Campaign, Locale, Order, OrderItem, PaymentMethod } from "@/lib/types";

export interface CartLineInput {
  kind: "product" | "giftcard";
  productId: string;
  ml: number;
  qty: number;
  amount?: number; // gift card value
  recipient?: string;
  message?: string;
}

export function campaignApplies(c: Campaign, subtotal: number, now = new Date()) {
  if (!c.active || subtotal < c.minSubtotal) return false;
  if (c.startsAt && new Date(c.startsAt) > now) return false;
  if (c.endsAt && new Date(c.endsAt) < now) return false;
  return true;
}

export function campaignDiscount(c: Campaign, subtotal: number) {
  return Math.min(subtotal, Math.round(c.type === "percent" ? (subtotal * c.value) / 100 : c.value));
}

/**
 * Prices every line from the database — the client's prices are never trusted.
 * Returns an error code if an item is unknown or out of stock.
 */
export type Priced = { items: OrderItem[]; subtotal: number; discount: number; deliveryFee: number; total: number; promoCode: string | null };
export type PriceError = { error: "empty_cart" | "invalid_qty" | "invalid_giftcard" | "unknown_item" | "out_of_stock" | "invalid_promo"; productId?: string };

export async function priceCart(lines: CartLineInput[], opts: { promoCode?: string | null; regionId?: string; delivery?: "courier" | "pickup" }): Promise<Priced | PriceError> {
  if (!Array.isArray(lines) || lines.length === 0 || lines.length > 50) return { error: "empty_cart" };
  const [products, brands, campaigns] = await Promise.all([db.list("products"), db.list("brands"), db.list("campaigns")]);
  const items: OrderItem[] = [];
  for (const l of lines) {
    const qty = Math.floor(Number(l.qty));
    if (!(qty >= 1 && qty <= 10)) return { error: "invalid_qty" };
    if (l.kind === "giftcard") {
      if (!GIFT_CARD_AMOUNTS.includes(Number(l.amount))) return { error: "invalid_giftcard" };
      items.push({ kind: "giftcard", productId: "giftcard", slug: "gift-card", name: "Gift card", brand: "LUXÉ", ml: 0, unitPrice: Number(l.amount), qty, meta: { recipient: String(l.recipient ?? "").slice(0, 80), message: String(l.message ?? "").slice(0, 300) } });
      continue;
    }
    const p = products.find((x) => x.id === l.productId && x.active);
    const v = p?.variants.find((x) => x.ml === Number(l.ml));
    if (!p || !v) return { error: "unknown_item" };
    if (v.stock < qty) return { error: "out_of_stock", productId: p.id };
    items.push({ kind: "product", productId: p.id, slug: p.slug, name: p.name, brand: brands.find((b) => b.id === p.brandId)?.name ?? "", ml: v.ml, unitPrice: v.price, qty });
  }
  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.qty, 0);
  let discount = 0;
  let promoCode: string | null = null;
  if (opts.promoCode) {
    const c = campaigns.find((x) => x.code.toUpperCase() === opts.promoCode!.trim().toUpperCase());
    if (!c || !campaignApplies(c, subtotal)) return { error: "invalid_promo" };
    discount = campaignDiscount(c, subtotal);
    promoCode = c.code;
  }
  const region = regions.find((r) => r.id === opts.regionId);
  const deliveryFee = opts.delivery === "pickup" || subtotal - discount >= FREE_DELIVERY_THRESHOLD ? 0 : (region?.deliveryFee ?? 0);
  return { items, subtotal, discount, deliveryFee, total: subtotal - discount + deliveryFee, promoCode };
}

export function onlinePaymentAvailable(m: PaymentMethod) {
  if (m === "click") return Boolean(process.env.CLICK_SERVICE_ID && process.env.CLICK_MERCHANT_ID && process.env.CLICK_SECRET_KEY);
  if (m === "payme") return Boolean(process.env.PAYME_MERCHANT_ID && process.env.PAYME_KEY);
  if (m === "uzum") return Boolean(process.env.UZUM_TERMINAL_ID && process.env.UZUM_API_KEY && process.env.UZUM_API_URL);
  return true; // cash / card on delivery
}

export async function nextOrderNumber() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const taken = new Set((await db.list("orders")).map((o) => o.number));
  for (;;) {
    const n = `LX-${ymd}-${Math.floor(10000 + Math.random() * 90000)}`;
    if (!taken.has(n)) return n;
  }
}

export async function createOrder(input: {
  lines: CartLineInput[];
  customer: Order["customer"];
  address: Order["address"];
  delivery: Order["delivery"];
  paymentMethod: PaymentMethod;
  promoCode?: string | null;
  locale: Locale;
  userId: string | null;
}): Promise<{ order: Order } | PriceError> {
  const priced = await priceCart(input.lines, { promoCode: input.promoCode, regionId: input.address.region, delivery: input.delivery });
  if ("error" in priced) return priced;
  const now = new Date().toISOString();
  const online = ["click", "payme", "uzum"].includes(input.paymentMethod);
  const order: Order = {
    id: newId("o_"),
    number: await nextOrderNumber(),
    createdAt: now,
    updatedAt: now,
    userId: input.userId,
    customer: input.customer,
    address: input.address,
    delivery: input.delivery,
    paymentMethod: input.paymentMethod,
    // Online orders wait for a verified provider callback; nothing is ever marked paid here.
    paymentStatus: online ? "pending" : "unpaid",
    status: "new",
    items: priced.items,
    subtotal: priced.subtotal,
    discount: priced.discount,
    deliveryFee: priced.deliveryFee,
    total: priced.total,
    promoCode: priced.promoCode,
    locale: input.locale,
    history: [{ at: now, status: "new" }],
  };
  await db.put("orders", order);
  // Reserve stock.
  for (const it of order.items) if (it.kind === "product") await adjustStock(it.productId, it.ml, -it.qty);
  notifyTelegram(order).catch((e) => console.error("[telegram]", e));
  return { order };
}

export async function adjustStock(productId: string, ml: number, delta: number) {
  const p = await db.get("products", productId);
  if (!p) return;
  const v = p.variants.find((x) => x.ml === ml);
  if (!v) return;
  v.stock = Math.max(0, v.stock + delta);
  await db.put("products", p);
}

/** Telegram Bot API notification (https://core.telegram.org/bots/api#sendmessage). */
export async function notifyTelegram(order: Order) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return;
  const esc = (s: string) => s.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]!);
  const lines = order.items.map((i) => `• ${esc(i.brand)} ${esc(i.name)}${i.ml ? ` ${i.ml}ml` : ""} × ${i.qty} — ${formatUZS(i.unitPrice * i.qty)}`);
  const text = [
    `<b>🛍 New order ${order.number}</b>`,
    `${esc(order.customer.name)} · ${esc(order.customer.phone)}`,
    order.delivery === "pickup" ? "Pickup" : `${esc(order.address.region)}, ${esc(order.address.city)}, ${esc(order.address.street)}`,
    "",
    ...lines,
    "",
    `<b>Total: ${formatUZS(order.total)}</b> · ${order.paymentMethod}`,
  ].join("\n");
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text, parse_mode: "HTML" }),
  });
}
