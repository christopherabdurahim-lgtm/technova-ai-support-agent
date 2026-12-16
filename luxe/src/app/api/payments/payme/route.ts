import type { NextRequest } from "next/server";
import { paymeAuthorized, paymeRpc } from "@/lib/server/payments";

/** Payme Merchant API endpoint (JSON-RPC 2.0). Payme expects HTTP 200 with an error object. */
export async function POST(req: NextRequest) {
  let rpc: { id?: number; method?: string; params?: Record<string, unknown> };
  try {
    rpc = await req.json();
  } catch {
    return Response.json({ id: null, error: { code: -32700, message: { ru: "Parse error", uz: "Parse error", en: "Parse error" } } });
  }
  if (!paymeAuthorized(req.headers.get("authorization"))) {
    return Response.json({ id: rpc.id ?? null, error: { code: -32504, message: { ru: "Недостаточно привилегий", uz: "Ruxsat yo'q", en: "Insufficient privileges" } } });
  }
  const out = await paymeRpc(String(rpc.method), rpc.params ?? {});
  return Response.json({ id: rpc.id ?? null, ...out });
}
