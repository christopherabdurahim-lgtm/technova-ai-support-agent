import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

export const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR)
  : path.join(process.cwd(), "storage", "uploads");
export const ALLOWED_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

const supabase = () => {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY, bucket = process.env.SUPABASE_STORAGE_BUCKET;
  return url && key && bucket ? { url: url.replace(/\/$/, ""), key, bucket } : null;
};

/** Check the file's magic bytes so a renamed HTML/SVG/script can't be stored as an "image". */
function matchesSignature(b: Buffer, ext: string) {
  const ascii = (start: number, len: number) => b.subarray(start, start + len).toString("latin1");
  switch (ext) {
    case "jpg": return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case "png": return b[0] === 0x89 && ascii(1, 3) === "PNG";
    case "webp": return ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP";
    case "avif": return ascii(4, 4) === "ftyp" && /avi[fs]/.test(ascii(8, 4));
    default: return false;
  }
}

/**
 * Stores an uploaded image and returns its public URL.
 * - Supabase Storage when SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / SUPABASE_STORAGE_BUCKET are set
 *   (required on serverless hosts such as Vercel, whose disk is not persistent);
 * - otherwise the local ./storage/uploads directory, served at /uploads/* (VPS / Docker with a volume).
 */
export async function storeImage(file: File) {
  const ext = ALLOWED_TYPES[file.type];
  if (!ext) throw new Error("Only JPEG, PNG, WebP or AVIF images are allowed");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Images must be 8 MB or smaller");
  const name = `${new Date().toISOString().slice(0, 10)}-${randomBytes(8).toString("hex")}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!matchesSignature(bytes, ext)) throw new Error("The file content is not a valid image");

  const sb = supabase();
  if (sb) {
    const res = await fetch(`${sb.url}/storage/v1/object/${sb.bucket}/products/${name}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${sb.key}`, "Content-Type": file.type, "x-upsert": "false" },
      body: bytes,
    });
    if (!res.ok) throw new Error(`Supabase upload failed (${res.status})`);
    return `${sb.url}/storage/v1/object/public/${sb.bucket}/products/${name}`;
  }
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, name), bytes);
  return `/uploads/${name}`;
}

export async function readUpload(name: string) {
  if (!/^[\w.-]+$/.test(name)) return null;
  try {
    return await readFile(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, name));
  } catch {
    return null;
  }
}
