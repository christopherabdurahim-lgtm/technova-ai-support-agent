import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, collections, products } from "@/db/schema";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [prods, cols, cats] = await Promise.all([
    db.select({ slug: products.slug, updatedAt: products.updatedAt, images: products.images }).from(products).where(eq(products.status, "active")),
    db.select({ slug: collections.slug }).from(collections),
    db.select({ slug: categories.slug }).from(categories),
  ]);
  const now = new Date();
  return [
    { url: siteUrl("/"), lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: siteUrl("/shop"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: siteUrl("/collections"), lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: siteUrl("/about"), changeFrequency: "monthly", priority: 0.5 },
    { url: siteUrl("/contact"), changeFrequency: "monthly", priority: 0.4 },
    ...cols.map((c) => ({ url: siteUrl(`/collections/${c.slug}`), changeFrequency: "weekly" as const, priority: 0.8 })),
    ...cats.map((c) => ({ url: siteUrl(`/shop?category=${c.slug}`), changeFrequency: "weekly" as const, priority: 0.7 })),
    ...prods.map((p) => ({ url: siteUrl(`/product/${p.slug}`), lastModified: p.updatedAt, changeFrequency: "weekly" as const, priority: 0.7, images: p.images.map((i) => siteUrl(i)) })),
  ];
}
