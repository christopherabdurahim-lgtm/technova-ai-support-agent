import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getCollections } from "@/lib/catalog";
import { SplitReveal, Parallax } from "@/components/motion/reveal";

export const metadata: Metadata = { title: "Collections", description: "Explore the NOIRÉ collections — Nocturne, Electric Bloom, Atelier and Noir Essentials.", alternates: { canonical: "/collections" } };

export default async function CollectionsPage() {
  const collections = await getCollections();
  return (
    <div className="pt-32 md:pt-40">
      <div className="container-x">
        <p className="eyebrow">The collections</p>
        <SplitReveal as="h1" immediate text={"Chapters of\nthe night."} className="display mt-3 text-6xl md:text-9xl" />
      </div>
      <div className="container-x mt-16 space-y-6 md:space-y-10">
        {collections.map((c, i) => (
          <Link key={c.slug} href={`/collections/${c.slug}`} className="group relative block h-[70svh] min-h-[460px] overflow-hidden rounded-[1.6rem]" data-cursor="view" data-testid="collection-tile">
            <Parallax className="absolute -inset-y-[12%] inset-x-0" amount={10}>
              {c.image && <Image src={c.image} alt={c.name} fill priority={i === 0} sizes="100vw" className="object-cover transition duration-[1.6s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105" />}
            </Parallax>
            <div className="absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/40 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-end p-6 md:p-14">
              <p className="eyebrow !text-bone/70">{String(i + 1).padStart(2, "0")} · {c.tagline} · {c.count} pieces</p>
              <h2 className="display mt-3 text-6xl md:text-9xl">{c.name}</h2>
              <p className="mt-4 max-w-lg text-bone/75">{c.description}</p>
              <span className="mt-8 inline-flex items-center gap-3 text-sm uppercase tracking-[0.18em]">
                Explore <span className="grid size-10 place-items-center rounded-full border border-bone/40 transition group-hover:rotate-45 group-hover:bg-accent group-hover:text-ink"><ArrowUpRight className="size-4" /></span>
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
