import { asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, collections } from "@/db/schema";
import { PageHeader } from "@/components/admin/ui";
import { TaxonomyManager } from "@/components/admin/taxonomy-manager";

export const metadata = { title: "Categories & collections" };

export default async function AdminCatalog() {
  const [cats, cols] = await Promise.all([
    db.select({ id: categories.id, name: categories.name, slug: categories.slug, description: categories.description, image: categories.image,
      count: sql<number>`(select count(*) from products p where p.category_id = "categories"."id")::int` }).from(categories).orderBy(asc(categories.sortOrder), asc(categories.name)),
    db.select({ id: collections.id, name: collections.name, slug: collections.slug, description: collections.description, tagline: collections.tagline, image: collections.image, featured: collections.featured,
      count: sql<number>`(select count(*) from products p where p.collection_id = "collections"."id")::int` }).from(collections).orderBy(asc(collections.sortOrder), asc(collections.name)),
  ]);
  return (
    <>
      <PageHeader title="Categories & collections" description="Categories power the shop filters and navigation; collections are editorial edits shown on the homepage and /collections." />
      <div className="grid gap-4 xl:grid-cols-2">
        <TaxonomyManager kind="category" items={cats} />
        <TaxonomyManager kind="collection" items={cols} />
      </div>
    </>
  );
}
