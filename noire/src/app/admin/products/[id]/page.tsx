import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, collections, products, variants } from "@/db/schema";
import { getSettings } from "@/lib/settings";
import { ProductForm } from "@/components/admin/product-form";

export const metadata = { title: "Edit product" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!UUID.test(id)) notFound();
  const [p, vs, cats, cols, s] = await Promise.all([
    db.query.products.findFirst({ where: eq(products.id, id) }),
    db.select().from(variants).where(eq(variants.productId, id)),
    db.select({ id: categories.id, name: categories.name }).from(categories).orderBy(asc(categories.sortOrder)),
    db.select({ id: collections.id, name: collections.name }).from(collections).orderBy(asc(collections.sortOrder)),
    getSettings(),
  ]);
  if (!p) notFound();
  return (
    <>
      {sp.created && <p className="mb-4 rounded-xl bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">Product created. Set it to Active when you are ready to publish.</p>}
      <ProductForm
        categories={cats}
        collections={cols}
        currency={s.currency}
        initial={{
          id: p.id, name: p.name, slug: p.slug, subtitle: p.subtitle ?? "", description: p.description ?? "", details: p.details ?? [],
          materials: p.materials ?? "", care: p.care ?? "", price: p.price / 100, compareAtPrice: p.compareAtPrice ? p.compareAtPrice / 100 : null,
          categoryId: p.categoryId, collectionId: p.collectionId, status: p.status, featured: p.featured, isNew: p.isNew,
          images: p.images, colors: p.colors, sizes: p.sizes,
          variants: vs.map((v) => ({ size: v.size, color: v.color, stock: v.stock, sku: v.sku })),
        }}
      />
    </>
  );
}
