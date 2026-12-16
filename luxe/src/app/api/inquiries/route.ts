import type { NextRequest } from "next/server";
import { bad, body, json, rateLimited, sameOrigin, str } from "@/lib/server/http";
import { db, newId } from "@/lib/server/db";
import { normalizeUzPhone } from "@/lib/format";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return bad("forbidden", 403);
  if (rateLimited(req, "inquiry", 5)) return bad("rate_limited", 429);
  const b = await body(req);
  const name = str(b?.name, 100), email = str(b?.email, 120), message = str(b?.message, 3000);
  const phone = normalizeUzPhone(str(b?.phone, 30)) ?? "";
  if (name.length < 2 || message.length < 5 || (!phone && !email)) return bad("invalid");
  await db.put("inquiries", { id: newId("q_"), createdAt: new Date().toISOString(), name, email, phone, topic: str(b?.topic, 40) || "other", message, status: "new" });
  return json({ ok: true }, 201);
}
