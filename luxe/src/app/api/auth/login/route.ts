import type { NextRequest } from "next/server";
import { bad, body, json, rateLimited, sameOrigin, str } from "@/lib/server/http";
import { signIn } from "@/lib/server/auth";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return bad("forbidden", 403);
  if (rateLimited(req, "login", 8)) return bad("rate_limited", 429);
  const b = await body(req);
  const s = await signIn(str(b?.email, 120), str(b?.password, 200));
  return s ? json({ role: s.role }) : bad("invalid_credentials", 401);
}
