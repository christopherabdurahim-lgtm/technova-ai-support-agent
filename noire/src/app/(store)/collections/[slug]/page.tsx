import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getCollection, listProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/product/product-card";
import { SplitReveal } from "@/components/motion/reveal";
import { Marquee } from "@/components/home/sections";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getCollection((await params).slug);
  if (!c) return { title: "Not found" };
  return { title: `${c.name} — ${c.tagline}`, description: c.description, alternates: { canonical: `/collections/${c.slug}` }, openGraph: { images: c.image ? [c.image] : [] } };
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  const c = await getCollection(slug);
  if (!c) notFound();
  const { items } = await listProducts({ collection: slug, perPage: 60 });
  return (
    <>
      <section className="relative flex h-[88svh] min-h-[560px] items-end overflow-hidden">
        {c.image && <Image src={c.image} alt={c.name} fill priority sizes="100vw" className="object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-ink/10" />
        <div className="absolute inset-0 bg-primary/15 mix-blend-color" />
        <div className="container-x relative pb-16">
          <p className="eyebrow !text-bone/80">{c.tagline}</p>
          <SplitReveal as="h1" immediate text={c.name} className="display mt-3 text-7xl md:text-[11rem]" />
          <p className="mt-6 max-w-xl text-lg text-bone/80">{c.description}</p>
        </div>
      </section>
      <Marquee items={[c.name, c.tagline, `${items.length} pieces`]} />
      <section className="container-x py-20">
        {items.length === 0 ? (
          <p className="text-smoke">New pieces for this collection are on their way.</p>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-12 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
            {items.map((p, i) => (
              <div key={p.id} className={i % 7 === 0 ? "md:col-span-2 md:row-span-2" : ""}>
                <ProductCard product={p} priority={i < 2} sizes={i % 7 === 0 ? "(min-width:768px) 50vw, 100vw" : "(min-width:1280px) 25vw, (min-width:768px) 33vw, 50vw"} />
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
