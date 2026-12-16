import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductView } from "@/components/product/product-view";
import { db, getProductBySlug } from "@/lib/server/db";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return {};
  const brand = await db.get("brands", p.brandId);
  return { title: `${brand?.name} ${p.name}`, description: p.description.en, openGraph: { images: [p.images[0]] } };
}

export default async function ProductPage({ params }: Props) {
  const p = await getProductBySlug((await params).slug);
  if (!p) notFound();
  const [all, reviews, brand] = await Promise.all([db.list("products"), db.list("reviews"), db.get("brands", p.brandId)]);
  const score = (o: typeof p) => (o.brandId === p.brandId ? 3 : 0) + o.families.filter((f) => p.families.includes(f)).length * 2 + (o.gender === p.gender ? 1 : 0);
  const related = all.filter((o) => o.active && o.id !== p.id).sort((a, b) => score(b) - score(a)).slice(0, 4);
  const approved = reviews.filter((r) => r.productId === p.id && r.approved).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${brand?.name} ${p.name} ${p.concentration}`,
    brand: { "@type": "Brand", name: brand?.name },
    description: p.description.en,
    image: p.images,
    sku: p.variants[0]?.sku,
    ...(approved.length ? { aggregateRating: { "@type": "AggregateRating", ratingValue: (approved.reduce((s, r) => s + r.rating, 0) / approved.length).toFixed(1), reviewCount: approved.length } } : {}),
    ...(!p.demoPrice ? { offers: p.variants.map((v) => ({ "@type": "Offer", priceCurrency: "UZS", price: v.price, availability: v.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" })) } : {}),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ProductView product={p} reviews={approved} related={related} />
    </>
  );
}
