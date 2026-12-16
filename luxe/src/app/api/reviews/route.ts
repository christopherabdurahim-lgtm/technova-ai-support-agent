import type { NextRequest } from "next/server";
import { bad, body, json, rateLimited, sameOrigin, str } from "@/lib/server/http";
import { db, newId } from "@/lib/server/db";
import { getSession } from "@/lib/server/auth";

/** Reviews are stored unapproved and published only after moderation in the admin panel. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return bad("forbidden", 403);
  if (rateLimited(req, "review", 3)) return bad("rate_limited", 429);
  const b = await body(req);
  const productId = str(b?.productId, 120), name = str(b?.name, 60), text = str(b?.text, 1500);
  const rating = Math.round(Number(b?.rating));
  if (!(await db.get("products", productId)) || name.length < 2 || text.length < 10 || !(rating >= 1 && rating <= 5)) return bad("invalid");
  const s = await getSession();
  await db.put("reviews", { id: newId("r_"), productId, createdAt: new Date().toISOString(), name, rating, text, approved: false, userId: s?.id ?? null });
  return json({ ok: true }, 201);
}
