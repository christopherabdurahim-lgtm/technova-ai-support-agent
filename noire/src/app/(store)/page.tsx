import { getCategories, getCollections, getFeaturedProducts, getNewArrivals } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/utils";
import { Hero } from "@/components/home/hero";
import { Lookbook } from "@/components/home/lookbook";
import { CategoryIndex, CollectionsShowcase, EditorialSplit, FeaturedRail, Manifesto, Marquee, ProductGridSection, Values } from "@/components/home/sections";
import { JsonLd } from "@/components/seo/json-ld";

export default async function HomePage() {
  const [settings, featured, arrivals, collections, categories] = await Promise.all([
    getSettings(), getFeaturedProducts(10), getNewArrivals(8), getCollections(), getCategories(),
  ]);
  const lead = collections.find((c) => c.featured) ?? collections[0];
  const freeOver = settings.shippingMethods.find((m) => m.freeOver !== null)?.freeOver;

  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: settings.name,
            url: siteUrl(),
            email: settings.email,
            telephone: settings.phone,
            address: settings.address,
            sameAs: Object.values(settings.social).filter(Boolean),
          },
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: settings.name,
            url: siteUrl(),
            potentialAction: { "@type": "SearchAction", target: `${siteUrl("/shop")}?q={search_term_string}`, "query-input": "required name=search_term_string" },
          },
        ]}
      />
      <Hero
        primary={settings.colors.primary}
        accent={settings.colors.accent}
        campaignImage="/images/editorial/noir-man.jpg"
        collectionHref={lead ? `/collections/${lead.slug}` : "/collections"}
        collectionName={lead?.name ?? "the collections"}
      />
      <Marquee items={collections.map((c) => `${c.name} — ${c.tagline}`)} />
      <Manifesto
        text={`${settings.name} was born after midnight in the Marais. We make clothes for the *hours that belong to you* — leather that absorbs the light, silk that holds it, and tailoring cut with *intent.* Fewer pieces. Better made. Worn for *decades.*`}
        signature="— The house of NOIRÉ, Paris"
      />
      <FeaturedRail products={featured} eyebrow="Featured" title="The edit" />
      <Lookbook
        title={lead?.name ?? "Lookbook"}
        href={lead ? `/collections/${lead.slug}` : "/shop"}
        items={featured.slice(0, 10).map((p) => ({ slug: p.slug, name: p.name, image: p.images[0] }))}
      />
      <CollectionsShowcase collections={collections} />
      <CategoryIndex categories={categories} />
      <ProductGridSection products={arrivals} eyebrow="Just landed" title="New arrivals" href="/shop?sort=newest" />
      <EditorialSplit
        image="/images/editorial/tailoring.jpg"
        eyebrow="The atelier"
        title={"Made slowly.\nWorn forever."}
        body="Every NOIRÉ jacket passes through more than forty pairs of hands. We canvas by hand, finish edges by hand and offer complimentary repairs for life — because the most sustainable piece is the one you never replace."
        href="/about"
        cta="Our story"
      />
      <Values
        items={[
          { title: "Made in Europe", body: "Crafted in family ateliers across France, Italy, Spain and Portugal." },
          { title: "Lifetime repairs", body: "Complimentary repairs on every leather and tailoring piece, forever." },
          { title: "30-day returns", body: "Changed your mind? Return within 30 days, no questions asked." },
          { title: "Complimentary shipping", body: freeOver ? `On every order over ${new Intl.NumberFormat(settings.locale, { style: "currency", currency: settings.currency, maximumFractionDigits: 0 }).format(freeOver / 100)}.` : "Fast, tracked and beautifully packed." },
        ]}
      />
      <Marquee items={["Wear your identity", "Made in Paris", "After dark", "Lifetime repairs"]} reverse />
    </>
  );
}
