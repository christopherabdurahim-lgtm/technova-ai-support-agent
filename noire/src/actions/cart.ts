"use server";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { products, variants } from "@/db/schema";

export type CartCheckInput = { variantId: string; quantity: number }[];
export type CartCheckLine = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  image: string;
  size: string;
  color: string;
  price: number;
  stock: number;
  available: boolean;
};

/** Returns the live price/stock for each cart line so the client never trusts stale data. */
export async function checkCart(input: CartCheckInput): Promise<CartCheckLine[]> {
  const ids = [...new Set(input.map((l) => l.variantId))].filter((id) => /^[0-9a-f-]{36}$/i.test(id)).slice(0, 50);
  if (!ids.length) return [];
  const rows = await db
    .select({
      variantId: variants.id,
      productId: products.id,
      slug: products.slug,
      name: products.name,
      images: products.images,
      size: variants.size,
      color: variants.color,
      price: products.price,
      stock: variants.stock,
      status: products.status,
    })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(inArray(variants.id, ids));
  return rows.map((r) => ({
    variantId: r.variantId, productId: r.productId, slug: r.slug, name: r.name, image: r.images[0] ?? "",
    size: r.size, color: r.color, price: r.price, stock: r.stock, available: r.status === "active" && r.stock > 0,
  }));
}

/** Resolve a size/colour choice to a purchasable variant (used by quick-add). */
export async function resolveVariant(productId: string, size: string, color?: string) {
  if (!/^[0-9a-f-]{36}$/i.test(productId)) return null;
  const rows = await db
    .select({ id: variants.id, color: variants.color, size: variants.size, stock: variants.stock })
    .from(variants)
    .where(eq(variants.productId, productId));
  const match = rows.filter((r) => r.size === size && (!color || r.color === color)).sort((a, b) => b.stock - a.stock)[0];
  return match ?? null;
}
