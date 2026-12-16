import { promises as fs } from "fs";
import path from "path";
import { UPLOAD_DIR } from "@/lib/server/db";

const TYPES: Record<string, string> = { ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".avif": "image/avif" };

/** Serves admin-uploaded images in file mode (Supabase mode returns public Storage URLs instead). */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[a-z0-9_-]+\.(webp|png|jpe?g|avif)$/i.test(name)) return new Response("Not found", { status: 404 });
  try {
    const buf = await fs.readFile(path.join(UPLOAD_DIR, name));
    return new Response(new Uint8Array(buf), { headers: { "content-type": TYPES[path.extname(name).toLowerCase()], "cache-control": "public, max-age=31536000, immutable" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
