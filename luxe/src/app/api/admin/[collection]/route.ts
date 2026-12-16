import type { NextRequest } from "next/server";
import { bad, body, json, sameOrigin } from "@/lib/server/http";
import { requireRole } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { PERMS, validate, type AdminCollection } from "@/lib/server/admin";

type Ctx = { params: Promise<{ collection: string }> };

export async function GET(_: NextRequest, { params }: Ctx) {
  const { collection } = await params;
  const perm = PERMS[collection];
  if (!perm) return bad("not_found", 404);
  if (!(await requireRole(perm.read))) return bad("unauthorized", 401);
  return json(await db.list(collection as AdminCollection));
}

/** Create or update (when body.id matches an existing record). */
export async function POST(req: NextRequest, { params }: Ctx) {
  if (!sameOrigin(req)) return bad("forbidden", 403);
  const { collection } = await params;
  const perm = PERMS[collection];
  if (!perm) return bad("not_found", 404);
  if (!(await requireRole(perm.write))) return bad("forbidden", 403);
  const input = await body(req);
  if (!input) return bad("invalid_body");
  const existing = typeof input.id === "string" ? await db.get(collection as AdminCollection, input.id) : null;
  const r = await validate(collection as AdminCollection, input, existing);
  if ("error" in r) return bad(r.error, 422);
  await db.put(collection as AdminCollection, r.ok);
  return json(r.ok, existing ? 200 : 201);
}
