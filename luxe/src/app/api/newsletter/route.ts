import type { NextRequest } from "next/server";
import { bad, body, json, rateLimited, str } from "@/lib/server/http";
import { db } from "@/lib/server/db";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "news", 5)) return bad("rate_limited", 429);
  const email = str((await body(req))?.email, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("invalid_email");
  await db.put("subscribers", { id: email, email, createdAt: new Date().toISOString() });
  return json({ ok: true });
}
