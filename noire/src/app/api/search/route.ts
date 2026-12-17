import { NextResponse, type NextRequest } from "next/server";
import { listProducts } from "@/lib/catalog";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.slice(0, 80) ?? "";
  if (q.trim().length < 2) return NextResponse.json({ items: [], total: 0 });
  const { items, total } = await listProducts({ q, perPage: 6 });
  return NextResponse.json(
    {
      total,
      items: items.map((p) => ({ id: p.id, slug: p.slug, name: p.name, subtitle: p.subtitle, price: p.price, image: p.images[0], category: p.categoryName })),
    },
    { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=120" } },
  );
}
