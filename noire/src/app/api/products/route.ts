import { NextResponse, type NextRequest } from "next/server";
import { getProductsByIds } from "@/lib/catalog";

/** Product cards by id — used by the wishlist (ids live in the browser). */
export async function GET(req: NextRequest) {
  const ids = (req.nextUrl.searchParams.get("ids") ?? "").split(",").filter((id) => /^[0-9a-f-]{36}$/i.test(id)).slice(0, 100);
  const items = await getProductsByIds(ids);
  return NextResponse.json({ items });
}
