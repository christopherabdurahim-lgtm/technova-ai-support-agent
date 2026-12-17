import "server-only";
import { cache } from "react";
import { and, asc, desc, eq, gte, inArray, lte, ne, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { categories, collections, products, type ColorOption } from "@/db/schema";

import type { ProductCard, ProductFilters, SortKey } from "./catalog-shared";
export { SORTS } from "./catalog-shared";
export type { ProductCard, ProductFilters, SortKey } from "./catalog-shared";

const stockSq = sql<number>`coalesce((select sum(v.stock) from variants v where v.product_id = "products"."id"), 0)::int`;
const ratingSq = sql<number>`coalesce((select avg(r.rating) from reviews r where r.product_id = "products"."id" and r.approved), 0)::float`;
const reviewCountSq = sql<number>`(select count(*) from reviews r where r.product_id = "products"."id" and r.approved)::int`;

const cardColumns = {
  id: products.id,
  slug: products.slug,
  name: products.name,
  subtitle: products.subtitle,
  price: products.price,
  compareAtPrice: products.compareAtPrice,
  images: products.images,
  colors: products.colors,
  sizes: products.sizes,
  isNew: products.isNew,
  featured: products.featured,
  categorySlug: categories.slug,
  categoryName: categories.name,
  stock: stockSq,
  rating: ratingSq,
  reviewCount: reviewCountSq,
};

function buildWhere(f: ProductFilters): SQL | undefined {
  const where: (SQL | undefined)[] = [eq(products.status, "active")];
  if (f.q?.trim()) {
    const term = `%${f.q.trim().replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
    where.push(
      or(
        sql`${products.name} ilike ${term}`,
        sql`${products.subtitle} ilike ${term}`,
        sql`${products.description} ilike ${term}`,
        sql`${products.materials} ilike ${term}`,
        sql`${categories.name} ilike ${term}`,
      ),
    );
  }
  if (f.category) where.push(eq(categories.slug, f.category));
  if (f.collection) where.push(eq(collections.slug, f.collection));
  if (f.colors?.length)
    where.push(
      or(...f.colors.map((c) => sql`${products.colors} @> ${JSON.stringify([{ name: c }])}::jsonb`)),
    );
  if (f.sizes?.length)
    where.push(sql`${products.sizes} ?| array[${sql.join(f.sizes.map((s) => sql`${s}`), sql`, `)}]::text[]`);
  if (typeof f.min === "number" && !Number.isNaN(f.min)) where.push(gte(products.price, f.min));
  if (typeof f.max === "number" && !Number.isNaN(f.max)) where.push(lte(products.price, f.max));
  if (f.inStock) where.push(sql`${stockSq} > 0`);
  if (f.onSale) where.push(sql`${products.compareAtPrice} is not null and ${products.compareAtPrice} > ${products.price}`);
  return and(...where);
}

function orderFor(sort: SortKey | undefined) {
  switch (sort) {
    case "newest":
      return [desc(products.createdAt)];
    case "price-asc":
      return [asc(products.price)];
    case "price-desc":
      return [desc(products.price)];
    case "rating":
      return [desc(ratingSq), desc(reviewCountSq)];
    default:
      return [desc(products.featured), desc(products.isNew), desc(products.createdAt)];
  }
}

export async function listProducts(f: ProductFilters = {}) {
  const perPage = Math.min(f.perPage ?? 12, 60);
  const page = Math.max(1, f.page ?? 1);
  const where = buildWhere(f);
  const base = db
    .select(cardColumns)
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .leftJoin(collections, eq(products.collectionId, collections.id))
    .where(where);

  const [items, [{ count }]] = await Promise.all([
    base.orderBy(...orderFor(f.sort)).limit(perPage).offset((page - 1) * perPage),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .leftJoin(collections, eq(products.collectionId, collections.id))
      .where(where),
  ]);
  return { items: items as ProductCard[], total: count, page, perPage, pages: Math.max(1, Math.ceil(count / perPage)) };
}

export const getFacets = cache(async () => {
  const rows = await db
    .select({ colors: products.colors, sizes: products.sizes, price: products.price })
    .from(products)
    .where(eq(products.status, "active"));
  const colorMap = new Map<string, string>();
  const sizeSet = new Set<string>();
  let min = Infinity;
  let max = 0;
  for (const r of rows) {
    r.colors.forEach((c) => colorMap.set(c.name, c.hex));
    r.sizes.forEach((s) => sizeSet.add(s));
    min = Math.min(min, r.price);
    max = Math.max(max, r.price);
  }
  const sizeOrder = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "36", "37", "38", "39", "40", "41", "42", "43", "44", "45", "46", "48", "50", "52", "One size"];
  const sizes = [...sizeSet].sort((a, b) => {
    const ia = sizeOrder.indexOf(a), ib = sizeOrder.indexOf(b);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib) || a.localeCompare(b);
  });
  return {
    colors: [...colorMap].map(([name, hex]) => ({ name, hex })).sort((a, b) => a.name.localeCompare(b.name)),
    sizes,
    priceMin: Number.isFinite(min) ? min : 0,
    priceMax: max,
  };
});

export const getCategories = cache(async () =>
  db
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      description: categories.description,
      image: categories.image,
      count: sql<number>`(select count(*) from products p where p.category_id = "categories"."id" and p.status = 'active')::int`,
    })
    .from(categories)
    .orderBy(asc(categories.sortOrder), asc(categories.name)),
);

export const getCollections = cache(async () =>
  db
    .select({
      id: collections.id,
      slug: collections.slug,
      name: collections.name,
      tagline: collections.tagline,
      description: collections.description,
      image: collections.image,
      featured: collections.featured,
      count: sql<number>`(select count(*) from products p where p.collection_id = "collections"."id" and p.status = 'active')::int`,
    })
    .from(collections)
    .orderBy(asc(collections.sortOrder), asc(collections.name)),
);

export const getCollection = cache(async (slug: string) =>
  db.query.collections.findFirst({ where: eq(collections.slug, slug) }),
);

export const getProductBySlug = cache(async (slug: string) => {
  const product = await db.query.products.findFirst({
    where: and(eq(products.slug, slug), eq(products.status, "active")),
    with: {
      category: true,
      collection: true,
      variants: { orderBy: (v, { asc }) => [asc(v.color), asc(v.size)] },
      reviews: {
        where: (r, { eq }) => eq(r.approved, true),
        orderBy: (r, { desc }) => [desc(r.createdAt)],
      },
    },
  });
  if (!product) return null;
  const ratings = product.reviews.map((r) => r.rating);
  const rating = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0;
  return { ...product, rating, reviewCount: ratings.length };
});
export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>;

export async function getRelatedProducts(p: { id: string; categoryId: number | null; collectionId: number | null }, limit = 4) {
  const rows = await db
    .select(cardColumns)
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(
      and(
        eq(products.status, "active"),
        ne(products.id, p.id),
        or(
          p.categoryId ? eq(products.categoryId, p.categoryId) : undefined,
          p.collectionId ? eq(products.collectionId, p.collectionId) : undefined,
        ),
      ),
    )
    .orderBy(
      desc(sql`case when ${products.categoryId} = ${p.categoryId ?? -1} then 1 else 0 end`),
      desc(products.featured),
    )
    .limit(limit);
  return rows as ProductCard[];
}

export async function getProductsByIds(ids: string[]) {
  if (!ids.length) return [];
  const rows = await db
    .select(cardColumns)
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(inArray(products.id, ids), eq(products.status, "active")));
  return rows as ProductCard[];
}

export async function getFeaturedProducts(limit = 8) {
  const rows = await db
    .select(cardColumns)
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.status, "active"), eq(products.featured, true)))
    .orderBy(desc(products.createdAt))
    .limit(limit);
  return rows as ProductCard[];
}

export async function getNewArrivals(limit = 8) {
  const rows = await db
    .select(cardColumns)
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.status, "active"), eq(products.isNew, true)))
    .orderBy(desc(products.createdAt))
    .limit(limit);
  return rows as ProductCard[];
}
