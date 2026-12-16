import type { NextRequest } from "next/server";
import { bad, body, json, rateLimited, sameOrigin, str } from "@/lib/server/http";
import { signUp } from "@/lib/server/auth";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return bad("forbidden", 403);
  if (rateLimited(req, "register", 5)) return bad("rate_limited", 429);
  const b = await body(req);
  const r = await signUp({ email: str(b?.email, 120), password: str(b?.password, 200), name: str(b?.name, 100), phone: str(b?.phone, 30) });
  return "error" in r ? bad(r.error, r.error === "exists" ? 409 : 400) : json({ role: r.role }, 201);
}
