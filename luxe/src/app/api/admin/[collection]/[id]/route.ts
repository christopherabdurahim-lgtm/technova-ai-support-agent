import type { NextRequest } from "next/server";
import { bad, body, json, sameOrigin } from "@/lib/server/http";
import { requireRole } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { PERMS, validate, type AdminCollection } from "@/lib/server/admin";

type Ctx = { params: Promise<{ collection: string; id: string }> };

export async function PATCH(req: NextRequest, { params }: Ctx) {
  if (!sameOrigin(req)) return bad("forbidden", 403);
  const { collection, id } = await params;
  const perm = PERMS[collection];
  if (!perm) return bad("not_found", 404);
  if (!(await requireRole(perm.write))) return bad("forbidden", 403);
  const existing = await db.get(collection as AdminCollection, id);
  if (!existing) return bad("not_found", 404);
  const patch = (await body(req)) ?? {};
  const r = await validate(collection as AdminCollection, { ...existing, ...patch, id }, existing);
  if ("error" in r) return bad(r.error, 422);
  await db.put(collection as AdminCollection, r.ok);
  return json(r.ok);
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  if (!sameOrigin(req)) return bad("forbidden", 403);
  const { collection, id } = await params;
  const perm = PERMS[collection];
  if (!perm) return bad("not_found", 404);
  if (!(await requireRole(perm.del))) return bad("forbidden", 403);
  await db.remove(collection as AdminCollection, id);
  return json({ ok: true });
}
