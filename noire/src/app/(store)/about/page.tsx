import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { FadeIn, Parallax, SplitReveal } from "@/components/motion/reveal";
import { Marquee } from "@/components/home/sections";

export const metadata: Metadata = { title: "Our story", description: "The house of NOIRÉ — after-dark luxury made slowly in European ateliers.", alternates: { canonical: "/about" } };

const CHAPTERS = [
  { year: "2014", title: "A studio in the Marais", body: "NOIRÉ began as a two-person leather studio above a jazz bar on Rue de Turenne. The first jacket took eleven weeks." },
  { year: "2018", title: "The atelier network", body: "We partnered with six family workshops across France, Italy, Spain and Portugal — each a specialist, each paid fairly." },
  { year: "2022", title: "Lifetime repairs", body: "Every leather and tailoring piece now comes with complimentary repairs for life. More than 3,000 pieces have come home to be mended." },
  { year: "2026", title: "Nocturne", body: "Our most complete collection yet: a study in black on black, cut for the hours that belong to you." },
];

export default async function AboutPage() {
  const s = await getSettings();
  return (
    <>
      <section className="container-x pt-32 md:pt-44">
        <p className="eyebrow">La maison</p>
        <SplitReveal as="h1" immediate text={"Made after\nmidnight."} className="display mt-4 text-6xl md:text-[10rem]" />
        <div className="mt-14 grid gap-10 md:grid-cols-2">
          <p className="font-display text-3xl leading-tight md:text-4xl">{s.description}</p>
          <p className="leading-relaxed text-smoke md:pt-2">We believe luxury is not a logo — it is time. Time spent choosing a hide, cutting a pattern by hand, setting a sleeve until it falls just so. We make fewer pieces, better, and we stand behind them for as long as you wear them.</p>
        </div>
      </section>
      <section className="container-x mt-24 grid gap-5 md:grid-cols-3">
        {["/images/editorial/rail.jpg", "/images/editorial/noir-man.jpg", "/images/editorial/knits.jpg"].map((src, i) => (
          <div key={src} className={`relative overflow-hidden rounded-[1.4rem] ${i === 1 ? "aspect-[3/4] md:translate-y-16" : "aspect-[3/4]"}`}>
            <Parallax className="absolute -inset-y-[10%] inset-x-0" amount={8}><Image src={src} alt="" fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover" /></Parallax>
          </div>
        ))}
      </section>
      <section className="container-x py-32">
        <p className="eyebrow mb-12">Chapters</p>
        <FadeIn selector="[data-ch]" className="divide-y divide-line border-y border-line">
          {CHAPTERS.map((c) => (
            <div key={c.year} data-ch className="grid gap-4 py-10 md:grid-cols-[10rem_1fr_1fr] md:gap-10">
              <span className="font-mono text-sm text-primary">{c.year}</span>
              <h2 className="font-display text-4xl">{c.title}</h2>
              <p className="text-smoke">{c.body}</p>
            </div>
          ))}
        </FadeIn>
      </section>
      <Marquee items={["Made in Europe", "Lifetime repairs", "Fewer, better", "Wear your identity"]} />
      <section className="container-x py-28 text-center">
        <SplitReveal text={"Come and see us\nin Paris."} className="display mx-auto text-5xl md:text-8xl" />
        <p className="mt-6 text-smoke">{s.address}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href="/contact" className="btn btn-primary">Book an appointment</Link>
          <Link href="/shop" className="btn btn-ghost">Shop online</Link>
        </div>
      </section>
    </>
  );
}
