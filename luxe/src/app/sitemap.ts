import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/server/db";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const { products } = await getCatalog();
  return [
    ...["", "/collection", "/finder", "/stores", "/gift-cards", "/contact"].map((p) => ({ url: base + p, changeFrequency: "weekly" as const })),
    ...products.map((p) => ({ url: `${base}/product/${p.slug}`, lastModified: p.createdAt })),
  ];
}
