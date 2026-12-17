"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { categories, collections, orderItems, products, variants } from "@/db/schema";
import { assertAdmin } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { IMAGE_HOSTS, isAllowedImageUrl } from "@/config/image-hosts";

const imageMsg = `Images must be uploaded files or https URLs from: ${IMAGE_HOSTS.join(", ")} (add hosts with EXTRA_IMAGE_HOSTS)`;

const money = z.coerce.number().min(0, "Must be 0 or more").max(1_000_000);

const productSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Name is required").max(140),
  slug: z.string().trim().max(90).optional(),
  subtitle: z.string().trim().max(160).default(""),
  description: z.string().trim().max(5000).default(""),
  details: z.array(z.string().trim().min(1).max(200)).max(20),
  materials: z.string().trim().max(1000).default(""),
  care: z.string().trim().max(1000).default(""),
  price: money,
  compareAtPrice: money.nullable(),
  categoryId: z.number().int().nullable(),
  collectionId: z.number().int().nullable(),
  status: z.enum(["active", "draft", "archived"]),
  featured: z.boolean(),
  isNew: z.boolean(),
  images: z.array(z.string().trim().min(1).max(1000).refine(isAllowedImageUrl, imageMsg)).min(1, "Add at least one image").max(12),
  colors: z.array(z.object({ name: z.string().trim().min(1).max(40), hex: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Colour must be #RRGGBB") })).min(1, "Add at least one colour").max(12),
  sizes: z.array(z.string().trim().min(1).max(20)).min(1, "Add at least one size").max(20),
  variants: z.array(z.object({ size: z.string(), color: z.string(), stock: z.coerce.number().int().min(0).max(100000), sku: z.string().trim().max(60).optional() })),
});

export type ProductInput = z.input<typeof productSchema>;
export type ProductActionResult = { ok: false; message: string; errors?: Record<string, string> } | { ok: true; id: string; message: string };

export async function saveProduct(raw: ProductInput): Promise<ProductActionResult> {
  await assertAdmin();
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { ok: false, message: "Please fix the highlighted fields.", errors };
  }
  const p = parsed.data;
  const slug = slugify(p.slug || p.name);
  if (!slug) return { ok: false, message: "Could not build a URL slug from the name.", errors: { slug: "Invalid slug" } };
  const clash = await db.query.products.findFirst({ where: and(eq(products.slug, slug), p.id ? ne(products.id, p.id) : undefined), columns: { id: true } });
  if (clash) return { ok: false, message: "Another product already uses this URL.", errors: { slug: "Slug already in use" } };
  if (new Set(p.colors.map((c) => c.name.toLowerCase())).size !== p.colors.length) return { ok: false, message: "Colour names must be unique.", errors: { colors: "Duplicate colour" } };
  if (new Set(p.sizes.map((s) => s.toLowerCase())).size !== p.sizes.length) return { ok: false, message: "Sizes must be unique.", errors: { sizes: "Duplicate size" } };

  const values = {
    name: p.name, slug, subtitle: p.subtitle, description: p.description, details: p.details, materials: p.materials, care: p.care,
    price: Math.round(p.price * 100), compareAtPrice: p.compareAtPrice ? Math.round(p.compareAtPrice * 100) : null,
    categoryId: p.categoryId, collectionId: p.collectionId, status: p.status, featured: p.featured, isNew: p.isNew,
    images: p.images, colors: p.colors, sizes: p.sizes, updatedAt: new Date(),
  };

  try {
    const id = await db.transaction(async (tx) => {
      const [row] = p.id
        ? await tx.update(products).set(values).where(eq(products.id, p.id)).returning({ id: products.id })
        : await tx.insert(products).values(values).returning({ id: products.id });
      if (!row) throw new Error("Product not found");

      // Variants: one per size × colour. Keep ids (and order history links) for combos that still exist.
      const wanted = p.colors.flatMap((c) => p.sizes.map((s) => ({ color: c.name, size: s })));
      const stockOf = (s: string, c: string) => p.variants.find((v) => v.size === s && v.color === c);
      const existing = await tx.select().from(variants).where(eq(variants.productId, row.id));
      // Drop combinations that no longer exist first (order lines keep their snapshot; variant_id is set null).
      const stale = existing.filter((e) => !wanted.some((w) => w.size === e.size && w.color === e.color)).map((e) => e.id);
      if (stale.length) await tx.delete(variants).where(inArray(variants.id, stale));
      const prefix = slug.split("-").map((w) => w[0]).join("").toUpperCase().slice(0, 4);
      for (const w of wanted) {
        const input = stockOf(w.size, w.color);
        const cur = existing.find((e) => e.size === w.size && e.color === w.color);
        if (cur) {
          await tx.update(variants).set({ stock: input?.stock ?? cur.stock, ...(input?.sku ? { sku: input.sku } : {}) }).where(eq(variants.id, cur.id));
        } else {
          const sku = input?.sku || `${prefix}-${w.color.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase()}-${w.size.replace(/\s+/g, "").toUpperCase()}-${row.id.slice(0, 4).toUpperCase()}`;
          await tx.insert(variants).values({ productId: row.id, size: w.size, color: w.color, stock: input?.stock ?? 0, sku });
        }
      }
      return row.id;
    });
    revalidatePath("/", "layout");
    return { ok: true, id, message: p.id ? "Product saved." : "Product created." };
  } catch (e) {
    const msg = (e as Error).message;
    if (msg.includes("variants_sku")) return { ok: false, message: "One of the SKUs is already used by another product.", errors: { variants: "Duplicate SKU" } };
    console.error("[admin] saveProduct", e);
    return { ok: false, message: "Could not save the product." };
  }
}

export async function deleteProduct(id: string) {
  await assertAdmin();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(orderItems).where(eq(orderItems.productId, id));
  if (n > 0) {
    // Keep sales history intact: archive instead of hard-deleting.
    await db.update(products).set({ status: "archived", updatedAt: new Date() }).where(eq(products.id, id));
  } else {
    await db.delete(products).where(eq(products.id, id));
  }
  revalidatePath("/", "layout");
  redirect(`/admin/products?notice=${n > 0 ? "archived" : "deleted"}`);
}

export async function setProductsStatus(ids: string[], status: "active" | "draft" | "archived") {
  await assertAdmin();
  if (!ids.length) return;
  await db.update(products).set({ status, updatedAt: new Date() }).where(inArray(products.id, ids));
  revalidatePath("/", "layout");
}

export async function updateStock(variantId: string, stock: number) {
  await assertAdmin();
  if (!Number.isInteger(stock) || stock < 0 || stock > 100000) return { ok: false, message: "Stock must be a whole number ≥ 0" };
  await db.update(variants).set({ stock }).where(eq(variants.id, variantId));
  revalidatePath("/admin/inventory");
  return { ok: true, message: "Stock updated" };
}

/* ── categories & collections ─────────────────────────────────────────── */
const taxonomySchema = z.object({
  kind: z.enum(["category", "collection"]),
  id: z.coerce.number().int().optional(),
  name: z.string().trim().min(2, "Name is required").max(80),
  slug: z.string().trim().max(80).optional(),
  description: z.string().trim().max(1000).default(""),
  tagline: z.string().trim().max(120).default(""),
  image: z.string().trim().max(1000).refine((s) => !s || isAllowedImageUrl(s), imageMsg).optional().nullable(),
  featured: z.boolean().optional(),
});

export async function saveTaxonomy(raw: z.input<typeof taxonomySchema>) {
  await assertAdmin();
  const parsed = taxonomySchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const t = parsed.data;
  const slug = slugify(t.slug || t.name);
  try {
    if (t.kind === "category") {
      const v = { name: t.name, slug, description: t.description, image: t.image || null };
      if (t.id) await db.update(categories).set(v).where(eq(categories.id, t.id));
      else await db.insert(categories).values({ ...v, sortOrder: 99 });
    } else {
      const v = { name: t.name, slug, description: t.description, tagline: t.tagline, image: t.image || null, featured: Boolean(t.featured) };
      if (t.id) await db.update(collections).set(v).where(eq(collections.id, t.id));
      else await db.insert(collections).values({ ...v, sortOrder: 99 });
    }
  } catch (e) {
    if ((e as Error).message.includes("slug")) return { ok: false, message: "That URL slug is already used." };
    throw e;
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved." };
}

export async function deleteTaxonomy(kind: "category" | "collection", id: number) {
  await assertAdmin();
  // Products keep existing; their category/collection is set to null by the foreign key.
  if (kind === "category") await db.delete(categories).where(eq(categories.id, id));
  else await db.delete(collections).where(eq(collections.id, id));
  revalidatePath("/", "layout");
  return { ok: true, message: "Deleted." };
}
