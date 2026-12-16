import type { NextRequest } from "next/server";
import { bad, json, sameOrigin } from "@/lib/server/http";
import { requireRole } from "@/lib/server/auth";
import { db, newId } from "@/lib/server/db";

const MAX = 5 * 1024 * 1024;
/** Magic-byte sniffing — the browser-supplied content type is not trusted. */
function sniff(b: Buffer): [string, string] | null {
  if (b.subarray(0, 4).toString("hex") === "89504e47") return ["png", "image/png"];
  if (b.subarray(0, 3).toString("hex") === "ffd8ff") return ["jpg", "image/jpeg"];
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return ["webp", "image/webp"];
  if (b.subarray(4, 12).toString().startsWith("ftypavi")) return ["avif", "image/avif"];
  return null;
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return bad("forbidden", 403);
  if (!(await requireRole("manager"))) return bad("forbidden", 403);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return bad("file_required");
  if (file.size > MAX) return bad("file_too_large", 413);
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf);
  if (!type) return bad("unsupported_type", 415);
  const url = await db.saveFile(`${newId("img_")}.${type[0]}`, buf, type[1]);
  return json({ url }, 201);
}
