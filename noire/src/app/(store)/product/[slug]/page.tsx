import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug, getRelatedProducts } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { getCurrentUser } from "@/lib/auth";
import { siteUrl } from "@/lib/utils";
import { toMajor } from "@/lib/money";
import { ProductGallery } from "@/components/product/gallery";
import { PurchasePanel } from "@/components/product/purchase-panel";
import { Reviews } from "@/components/product/reviews";
import { Accordion } from "@/components/ui/accordion";
import { ProductGridSection } from "@/components/home/sections";
import { JsonLd } from "@/components/seo/json-ld";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return { title: "Not found" };
  const description = p.description.slice(0, 155);
  return {
    title: `${p.name} — ${p.subtitle}`,
    description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: p.name, description, images: p.images.slice(0, 1).map((url) => ({ url, width: 1100, height: 1375, alt: p.name })) },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [p, settings, user] = await Promise.all([getProductBySlug(slug), getSettings(), getCurrentUser()]);
  if (!p) notFound();
  const related = await getRelatedProducts({ id: p.id, categoryId: p.categoryId, collectionId: p.collectionId }, 4);
  const inStock = p.variants.some((v) => v.stock > 0);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: p.name,
          description: p.description,
          image: p.images.map((i) => siteUrl(i)),
          sku: p.variants[0]?.sku,
          brand: { "@type": "Brand", name: settings.name },
          category: p.category?.name,
          offers: {
            "@type": "Offer",
            url: siteUrl(`/product/${p.slug}`),
            priceCurrency: settings.currency,
            price: toMajor(p.price, settings.currency).toFixed(2),
            availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            itemCondition: "https://schema.org/NewCondition",
          },
          ...(p.reviewCount ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating.toFixed(1), reviewCount: p.reviewCount } } : {}),
        }}
      />
      <div className="container-x pt-24 md:pt-36">
        <div className="grid gap-10 md:grid-cols-[1.15fr_1fr] lg:gap-16 xl:grid-cols-[1.35fr_1fr]">
          <ProductGallery images={p.images} name={p.name} primary={settings.colors.primary} accent={settings.colors.accent} />
          <div className="md:sticky md:top-28 md:self-start">
            <PurchasePanel
              product={{
                id: p.id, slug: p.slug, name: p.name, subtitle: p.subtitle, price: p.price, compareAtPrice: p.compareAtPrice,
                image: p.images[0], colors: p.colors, sizes: p.sizes,
                variants: p.variants.map((v) => ({ id: v.id, size: v.size, color: v.color, stock: v.stock, sku: v.sku })),
                rating: p.rating, reviewCount: p.reviewCount, categoryName: p.category?.name ?? null, categorySlug: p.category?.slug ?? null,
              }}
            />
            <div className="mt-10">
              <Accordion
                items={[
                  { title: "Description", content: <p>{p.description}</p> },
                  { title: "Details", content: <ul className="list-inside list-disc space-y-1">{p.details.map((d) => <li key={d}>{d}</li>)}</ul> },
                  { title: "Materials & care", content: <><p>{p.materials}</p><p className="mt-3">{p.care}</p></> },
                  {
                    title: "Shipping & returns",
                    content: (
                      <ul className="space-y-1">
                        {settings.shippingMethods.map((m) => (
                          <li key={m.id}>
                            <span className="text-bone">{m.label}</span> — {m.description}
                          </li>
                        ))}
                        <li className="pt-2">Free returns within 30 days of delivery.</li>
                      </ul>
                    ),
                  },
                ]}
              />
              {p.collection && (
                <p className="mt-6 text-xs text-mist">
                  Part of the <a href={`/collections/${p.collection.slug}`} className="link-underline text-bone">{p.collection.name}</a> collection.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
      <Reviews productId={p.id} productSlug={p.slug} reviews={p.reviews} rating={p.rating} defaultName={user?.name} />
      {related.length > 0 && <ProductGridSection products={related} eyebrow="You may also like" title="Complete the look" href={p.category ? `/shop?category=${p.category.slug}` : "/shop"} />}
    </>
  );
}
