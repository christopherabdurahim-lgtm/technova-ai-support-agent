import { asc } from "drizzle-orm";
import { db } from "@/db";
import { categories, collections } from "@/db/schema";
import { getSettings } from "@/lib/settings";
import { ProductForm } from "@/components/admin/product-form";

export const metadata = { title: "New product" };

export default async function NewProduct() {
  const [cats, cols, s] = await Promise.all([
    db.select({ id: categories.id, name: categories.name }).from(categories).orderBy(asc(categories.sortOrder)),
    db.select({ id: collections.id, name: collections.name }).from(collections).orderBy(asc(collections.sortOrder)),
    getSettings(),
  ]);
  return (
    <ProductForm
      categories={cats}
      collections={cols}
      currency={s.currency}
      initial={{
        name: "", slug: "", subtitle: "", description: "", details: [], materials: "", care: "",
        price: 0, compareAtPrice: null, categoryId: cats[0]?.id ?? null, collectionId: null,
        status: "draft", featured: false, isNew: true, images: [],
        colors: [{ name: "Black", hex: "#0d0d0f" }], sizes: ["XS", "S", "M", "L", "XL"], variants: [],
      }}
    />
  );
}
