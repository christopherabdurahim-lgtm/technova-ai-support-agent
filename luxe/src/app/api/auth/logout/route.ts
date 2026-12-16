import { json } from "@/lib/server/http";
import { signOut } from "@/lib/server/auth";
export async function POST() {
  await signOut();
  return json({ ok: true });
}
