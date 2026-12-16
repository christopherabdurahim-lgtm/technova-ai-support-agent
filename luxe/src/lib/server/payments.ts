import "server-only";
import { createHash, timingSafeEqual } from "crypto";
import { db } from "./db";
import { adjustStock } from "./orders";
import type { Order } from "@/lib/types";

/**
 * Payment provider integrations — server side only.
 *
 * Orders are marked paid exclusively from these verified provider callbacks:
 *  • Click  — SHOP API "Prepare"/"Complete" callbacks, MD5 sign_string verification.
 *  • Payme  — Merchant API (JSON-RPC 2.0) with Basic auth "Paycom:<KEY>".
 *  • Uzum   — architecture placeholder; implement against Uzum Bank's merchant
 *             documentation once the retailer receives credentials.
 * Every handler re-checks the order and its amount against the database.
 */

const md5 = (s: string) => createHash("md5").update(s).digest("hex");
const site = () => process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

async function saveOrder(o: Order) {
  o.updatedAt = new Date().toISOString();
  await db.put("orders", o);
}
async function markPaid(o: Order, provider: string, transactionId: string) {
  o.paymentStatus = "paid";
  if (o.status === "new") {
    o.status = "confirmed";
    o.history.push({ at: new Date().toISOString(), status: "confirmed", note: `Paid via ${provider} (${transactionId})` });
  }
}

// ───────────────────────────── Checkout URLs ─────────────────────────────
export function checkoutUrl(provider: string, o: Order): string | null {
  const ret = `${site()}/order/${o.id}`;
  if (provider === "click" && process.env.CLICK_SERVICE_ID && process.env.CLICK_MERCHANT_ID) {
    const q = new URLSearchParams({ service_id: process.env.CLICK_SERVICE_ID, merchant_id: process.env.CLICK_MERCHANT_ID, amount: String(o.total), transaction_param: o.id, return_url: ret });
    return `https://my.click.uz/services/pay?${q}`;
  }
  if (provider === "payme" && process.env.PAYME_MERCHANT_ID) {
    const host = process.env.PAYME_TEST_MODE === "false" ? "https://checkout.paycom.uz" : "https://checkout.test.paycom.uz";
    const params = `m=${process.env.PAYME_MERCHANT_ID};ac.order_id=${o.id};a=${o.total * 100};c=${ret}`;
    return `${host}/${Buffer.from(params).toString("base64")}`;
  }
  return null;
}

// ───────────────────────────── Click ─────────────────────────────
export async function clickCallback(form: URLSearchParams, stage: "prepare" | "complete") {
  const f = (k: string) => form.get(k) ?? "";
  const secret = process.env.CLICK_SECRET_KEY ?? "";
  const base = { click_trans_id: f("click_trans_id"), merchant_trans_id: f("merchant_trans_id") };
  const fail = (error: number, error_note: string) => ({ ...base, error, error_note });
  if (!secret) return fail(-8, "Not configured");

  const signSrc = stage === "prepare"
    ? f("click_trans_id") + f("service_id") + secret + f("merchant_trans_id") + f("amount") + f("action") + f("sign_time")
    : f("click_trans_id") + f("service_id") + secret + f("merchant_trans_id") + f("merchant_prepare_id") + f("amount") + f("action") + f("sign_time");
  const expected = Buffer.from(md5(signSrc));
  const given = Buffer.from(f("sign_string"));
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return fail(-1, "SIGN CHECK FAILED!");
  if (f("service_id") !== process.env.CLICK_SERVICE_ID) return fail(-8, "Error in request from click");
  if (f("action") !== (stage === "prepare" ? "0" : "1")) return fail(-3, "Action not found");

  const o = await db.get("orders", f("merchant_trans_id"));
  if (!o || o.paymentMethod !== "click") return fail(-5, "Order does not exist");
  if (Math.abs(Number(f("amount")) - o.total) > 0.009) return fail(-2, "Incorrect parameter amount");
  if (o.paymentStatus === "paid") return fail(-4, "Already paid");
  if (o.status === "cancelled") return fail(-9, "Transaction cancelled");

  if (stage === "prepare") {
    o.payment = { provider: "click", transactionId: f("click_trans_id"), state: 1, createTime: Date.now() };
    await saveOrder(o);
    return { ...base, merchant_prepare_id: o.id, error: 0, error_note: "Success" };
  }
  if (f("merchant_prepare_id") !== o.id || o.payment?.transactionId !== f("click_trans_id")) return fail(-6, "Transaction does not exist");
  if (Number(f("error")) < 0) {
    o.paymentStatus = "failed";
    o.payment = { ...o.payment, state: -1, cancelTime: Date.now() };
    await saveOrder(o);
    return fail(-9, "Transaction cancelled");
  }
  markPaid(o, "Click", f("click_trans_id"));
  o.payment = { ...o.payment, state: 2, performTime: Date.now() };
  await saveOrder(o);
  return { ...base, merchant_confirm_id: o.id, error: 0, error_note: "Success" };
}

// ───────────────────────────── Payme ─────────────────────────────
const TIMEOUT = 12 * 60 * 60 * 1000;
type RpcError = { code: number; message: { ru: string; uz: string; en: string }; data?: string };
const err = (code: number, en: string, data?: string): { error: RpcError } => ({ error: { code, message: { ru: en, uz: en, en }, data } });

export function paymeAuthorized(header: string | null) {
  const key = process.env.PAYME_KEY;
  if (!key || !header?.startsWith("Basic ")) return false;
  const expected = Buffer.from(`Basic ${Buffer.from(`Paycom:${key}`).toString("base64")}`);
  const given = Buffer.from(header);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

async function findByTransaction(id: string) {
  return (await db.list("orders")).find((o) => o.payment?.provider === "payme" && o.payment.transactionId === id) ?? null;
}
function txView(o: Order) {
  const p = o.payment!;
  return { create_time: p.createTime ?? 0, perform_time: p.performTime ?? 0, cancel_time: p.cancelTime ?? 0, transaction: o.id, state: p.state, reason: p.reason ?? null };
}

export async function paymeRpc(method: string, params: Record<string, any>): Promise<{ result: unknown } | { error: RpcError }> {
  const orderFor = async () => {
    const o = await db.get("orders", String(params.account?.order_id ?? ""));
    if (!o || o.paymentMethod !== "payme") return err(-31050, "Order not found", "order_id");
    if (o.status === "cancelled" || o.paymentStatus === "paid") return err(-31051, "Order is not payable", "order_id");
    if (Number(params.amount) !== o.total * 100) return err(-31001, "Incorrect amount");
    return o;
  };

  switch (method) {
    case "CheckPerformTransaction": {
      const o = await orderFor();
      return "error" in o ? o : { result: { allow: true } };
    }
    case "CreateTransaction": {
      const existing = await findByTransaction(String(params.id));
      if (existing) {
        if (existing.payment!.state !== 1) return err(-31008, "Unable to complete operation");
        if (Date.now() - (existing.payment!.createTime ?? 0) > TIMEOUT) {
          existing.payment = { ...existing.payment!, state: -1, cancelTime: Date.now(), reason: 4 };
          await saveOrder(existing);
          return err(-31008, "Transaction timed out");
        }
        return { result: { create_time: existing.payment!.createTime, transaction: existing.id, state: 1 } };
      }
      const o = await orderFor();
      if ("error" in o) return o;
      if (o.payment?.provider === "payme" && o.payment.state === 1) return err(-31099, "Order has a pending transaction", "order_id");
      o.payment = { provider: "payme", transactionId: String(params.id), state: 1, createTime: Number(params.time) || Date.now() };
      o.paymentStatus = "pending";
      await saveOrder(o);
      return { result: { create_time: o.payment.createTime, transaction: o.id, state: 1 } };
    }
    case "PerformTransaction": {
      const o = await findByTransaction(String(params.id));
      if (!o) return err(-31003, "Transaction not found");
      const p = o.payment!;
      if (p.state === 2) return { result: { transaction: o.id, perform_time: p.performTime, state: 2 } };
      if (p.state !== 1) return err(-31008, "Unable to complete operation");
      if (Date.now() - (p.createTime ?? 0) > TIMEOUT) {
        o.payment = { ...p, state: -1, cancelTime: Date.now(), reason: 4 };
        await saveOrder(o);
        return err(-31008, "Transaction timed out");
      }
      o.payment = { ...p, state: 2, performTime: Date.now() };
      markPaid(o, "Payme", p.transactionId);
      await saveOrder(o);
      return { result: { transaction: o.id, perform_time: o.payment.performTime, state: 2 } };
    }
    case "CancelTransaction": {
      const o = await findByTransaction(String(params.id));
      if (!o) return err(-31003, "Transaction not found");
      const p = o.payment!;
      if (p.state === 1 || p.state === 2) {
        const performed = p.state === 2;
        o.payment = { ...p, state: performed ? -2 : -1, cancelTime: Date.now(), reason: Number(params.reason) || null };
        o.paymentStatus = performed ? "refunded" : "failed";
        if (o.status !== "delivered") {
          o.status = "cancelled";
          o.history.push({ at: new Date().toISOString(), status: "cancelled", note: "Payme cancellation" });
          for (const it of o.items) if (it.kind === "product") await adjustStock(it.productId, it.ml, it.qty);
        }
        await saveOrder(o);
      }
      return { result: { transaction: o.id, cancel_time: o.payment!.cancelTime, state: o.payment!.state } };
    }
    case "CheckTransaction": {
      const o = await findByTransaction(String(params.id));
      return o ? { result: txView(o) } : err(-31003, "Transaction not found");
    }
    case "GetStatement": {
      const from = Number(params.from), to = Number(params.to);
      const list = (await db.list("orders")).filter((o) => o.payment?.provider === "payme" && (o.payment.createTime ?? 0) >= from && (o.payment.createTime ?? 0) <= to);
      return { result: { transactions: list.map((o) => ({ id: o.payment!.transactionId, time: o.payment!.createTime, amount: o.total * 100, account: { order_id: o.id }, ...txView(o) })) } };
    }
    default:
      return err(-32601, "Method not found");
  }
}
