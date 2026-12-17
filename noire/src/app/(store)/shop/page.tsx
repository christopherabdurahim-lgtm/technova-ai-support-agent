import type { Metadata } from "next";
import { getCategories, getCollections, getFacets, listProducts } from "@/lib/catalog";
import { parseFilters } from "@/lib/search-params";
import { ShopView } from "@/components/shop/shop-view";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const f = parseFilters(await searchParams);
  const cats = await getCategories();
  const cat = cats.find((c) => c.slug === f.category);
  const title = f.q ? `Search: ${f.q}` : cat ? cat.name : "Shop all";
  return {
    title,
    description: cat?.description ?? "Explore the full NOIRÉ collection — leather, tailoring, evening wear and accessories.",
    alternates: { canonical: cat ? `/shop?category=${cat.slug}` : "/shop" },
    robots: f.q || f.colors?.length || f.sizes?.length ? { index: false, follow: true } : undefined,
  };
}

export default async function ShopPage({ searchParams }: Props) {
  const filters = parseFilters(await searchParams);
  const [result, facets, categories, collections] = await Promise.all([
    listProducts({ ...filters, perPage: 12 }), getFacets(), getCategories(), getCollections(),
  ]);
  const cat = categories.find((c) => c.slug === filters.category);
  const col = collections.find((c) => c.slug === filters.collection);
  return (
    <ShopView
      result={result}
      facets={facets}
      categories={categories.map((c) => ({ slug: c.slug, name: c.name, count: c.count }))}
      collections={collections.map((c) => ({ slug: c.slug, name: c.name, count: c.count }))}
      filters={filters}
      heading={filters.q ? `“${filters.q}”` : cat?.name ?? col?.name ?? "All pieces"}
      eyebrow={filters.q ? "Search results" : cat ? "Category" : col ? "Collection" : "The shop"}
      intro={cat?.description ?? col?.description ?? null}
    />
  );
}
