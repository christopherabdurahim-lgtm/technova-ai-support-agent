"use client";
import Link from "next/link";
import Image from "next/image";
import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useCatalog, useI18n } from "../providers";
import { ProductCard } from "../product-card";
import { Reveal, SectionHeading, SplitText } from "../motion";
import { NewsletterForm } from "../footer";
import { IconArrow, IconGift, IconPin } from "../icons";
import type { I18nText, Product } from "@/lib/types";

export function BrandMarquee() {
  const { brands } = useCatalog();
  const { t } = useI18n();
  const row = [...brands, ...brands];
  return (
    <section className="relative overflow-hidden border-y border-gold/10 bg-coal py-10" aria-label={t.home.brandsTitle}>
      <div className="marquee flex w-max items-center gap-16 hover:[animation-play-state:paused]">
        {row.map((b, i) => (
          <Link key={i} href={`/collection?brand=${b.slug}`} className="font-display flex items-center gap-16 text-3xl whitespace-nowrap text-ivory/50 transition-colors hover:text-gold md:text-4xl" tabIndex={i >= brands.length ? -1 : 0}>
            {b.name}
            <span className="text-sm text-gold/50">✦</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function Categories() {
  const { t, tx } = useI18n();
  const { categories, products } = useCatalog();
  const pick = (f: (p: Product) => boolean) => products.find(f);
  const tiles = [
    { slug: "women", href: "/collection?gender=women", p: pick((p) => p.gender === "women" && p.bottle.shape === "flask") ?? pick((p) => p.gender === "women"), span: "md:col-span-2 md:row-span-2" },
    { slug: "men", href: "/collection?gender=men", p: pick((p) => p.gender === "men"), span: "" },
    { slug: "unisex", href: "/collection?gender=unisex", p: pick((p) => p.gender === "unisex" && p.segment === "niche"), span: "" },
    { slug: "arabic", href: "/collection?segment=arabic", p: pick((p) => p.segment === "arabic"), span: "" },
    { slug: "niche", href: "/collection?segment=niche", p: pick((p) => p.slug.includes("baccarat")), span: "" },
    { slug: "designer", href: "/collection?segment=designer", p: pick((p) => p.segment === "designer" && p.gender === "men"), span: "" },
    { slug: "exclusive", href: "/collection?collection=exclusive", p: pick((p) => p.slug.includes("naxos")), span: "" },
    { slug: "gift", href: "/collection?collection=gift", p: pick((p) => p.slug.includes("roses")), span: "md:col-span-2" },
  ];
  const name = (slug: string) => tx(categories.find((c) => c.slug === slug)?.name as I18nText);

  return (
    <section className="mx-auto max-w-[1600px] px-6 py-28 md:px-10 md:py-40">
      <div className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <SectionHeading eyebrow={t.home.catEyebrow} title={t.home.catTitle} />
        <Reveal><Link href="/collection" className="label link-underline text-ivory/70 hover:text-gold">{t.cat.all} →</Link></Reveal>
      </div>
      <div className="grid auto-rows-[220px] grid-cols-2 gap-3 md:auto-rows-[260px] md:grid-cols-4 md:gap-4">
        {tiles.map((tile, i) => (
          <Reveal key={tile.slug} delay={(i % 4) * 0.07} className={tile.span}>
            <Link href={tile.href} className="group product-stage relative block h-full overflow-hidden" style={{ ["--tint" as string]: tile.p?.bottle.liquid }}>
              {tile.p && (
                <Image src={tile.p.images[i % 2 === 0 ? 0 : 1]} alt="" fill sizes="(max-width:768px) 50vw, 25vw" className="object-contain p-6 transition-transform duration-[1.4s] ease-[var(--ease-luxe)] group-hover:scale-110 group-hover:-rotate-2" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5">
                <h3 className="font-display text-2xl leading-tight md:text-3xl">{name(tile.slug)}</h3>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-ivory/25 transition-all duration-500 group-hover:border-gold group-hover:bg-gold group-hover:text-ink"><IconArrow width={15} /></span>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function Featured() {
  const { t } = useI18n();
  const { products } = useCatalog();
  const list = products.filter((p) => p.collections.includes("bestseller")).slice(0, 8);
  return (
    <section className="mx-auto max-w-[1600px] px-6 pb-32 md:px-10">
      <SectionHeading eyebrow={t.home.featuredEyebrow} title={t.home.featuredTitle} className="mb-14" />
      <div className="grid grid-cols-2 gap-x-3 gap-y-12 md:gap-x-5 lg:grid-cols-4">
        {list.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
      </div>
      <Reveal className="mt-16 flex justify-center">
        <Link href="/collection" className="btn btn-ghost">{t.home.viewAll}</Link>
      </Reveal>
    </section>
  );
}

export function FinderTeaser() {
  const { t } = useI18n();
  const { products } = useCatalog();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y1 = useTransform(scrollYProgress, [0, 1], [120, -120]);
  const y2 = useTransform(scrollYProgress, [0, 1], [40, -200]);
  const y3 = useTransform(scrollYProgress, [0, 1], [200, -60]);
  const trio = ["kilian-angels-share-edp", "mfk-baccarat-rouge-540-edp", "byredo-gypsy-water-edp"].map((s) => products.find((p) => p.slug === s)).filter(Boolean) as Product[];
  return (
    <section ref={ref} className="relative overflow-hidden bg-gradient-to-b from-ink via-wine/40 to-ink py-32 md:py-48">
      <div className="mx-auto grid max-w-[1600px] items-center gap-16 px-6 md:grid-cols-2 md:px-10">
        <div className="relative z-10">
          <p className="eyebrow mb-6">{t.home.finderEyebrow}</p>
          <SplitText as="h2" text={t.home.finderTitle} className="font-display text-[clamp(2.4rem,5vw,4.6rem)] leading-[1]" />
          <Reveal delay={0.2}><p className="mt-8 max-w-md text-lg text-ivory/65">{t.home.finderText}</p></Reveal>
          <Reveal delay={0.3}><Link href="/finder" className="btn btn-gold mt-10">{t.home.finderCta} <IconArrow width={16} /></Link></Reveal>
        </div>
        <div className="relative h-[420px] md:h-[560px]" aria-hidden>
          {trio.map((p, i) => (
            <motion.div key={p.id} style={{ y: [y1, y2, y3][i] }} className={["absolute top-[8%] left-[2%] h-[62%] w-[42%]", "absolute top-[0%] left-[32%] z-10 h-[80%] w-[46%]", "absolute top-[22%] right-[0%] h-[60%] w-[38%]"][i]}>
              <Image src={p.images[i]} alt="" fill sizes="25vw" className="object-contain drop-shadow-[0_40px_60px_rgba(0,0,0,.6)]" />
            </motion.div>
          ))}
          <div className="absolute inset-x-[10%] bottom-[6%] h-24 rounded-[50%] bg-gold/10 blur-3xl" />
        </div>
      </div>
    </section>
  );
}

export function NewArrivals() {
  const { t } = useI18n();
  const { products } = useCatalog();
  const list = products.filter((p) => p.collections.includes("new"));
  return (
    <section className="py-28 md:py-40">
      <div className="mx-auto mb-12 flex max-w-[1600px] items-end justify-between px-6 md:px-10">
        <SectionHeading eyebrow={t.home.newEyebrow} title={t.home.newTitle} />
        <Link href="/collection?collection=new" className="label link-underline hidden text-ivory/70 hover:text-gold md:block">{t.common.seeMore} →</Link>
      </div>
      <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-4 md:gap-6 md:px-10" data-lenis-prevent-wheel>
        {list.map((p, i) => (
          <div key={p.id} className="w-[72vw] shrink-0 snap-start sm:w-[42vw] lg:w-[24vw]">
            <ProductCard product={p} index={i} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function PromoStrip({ campaign }: { campaign: { code: string; title: I18nText } | null }) {
  const { t, tx } = useI18n();
  if (!campaign) return null;
  return (
    <section className="border-y border-gold/15 bg-gradient-to-r from-wine via-burgundy/70 to-wine">
      <div className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-4 px-6 py-8 text-center md:flex-row md:px-10 md:text-left">
        <div>
          <p className="eyebrow mb-2">{t.home.promoEyebrow}</p>
          <p className="font-display text-2xl md:text-3xl">{tx(campaign.title)}</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="border border-dashed border-gold/60 px-5 py-2.5 font-mono text-sm tracking-[0.3em] text-gold">{campaign.code}</span>
          <Link href="/collection" className="btn btn-ghost h-11">{t.hero.explore}</Link>
        </div>
      </div>
    </section>
  );
}

export function GiftAndStores() {
  const { t } = useI18n();
  return (
    <section className="mx-auto grid max-w-[1600px] gap-4 px-6 py-28 md:grid-cols-2 md:px-10 md:py-36">
      <Reveal>
        <Link href="/gift-cards" className="group relative flex aspect-[5/4] flex-col justify-end overflow-hidden bg-gradient-to-br from-umber via-onyx to-ink p-8 md:p-12">
          <div className="absolute top-[14%] right-[10%] h-[46%] w-[58%] rotate-[-8deg] rounded-lg border border-gold/40 bg-gradient-to-br from-gold-light via-gold to-gold-deep shadow-[0_40px_80px_-20px_rgba(0,0,0,.8)] transition-transform duration-[1.2s] ease-[var(--ease-luxe)] group-hover:rotate-[-3deg] group-hover:scale-105">
            <span className="font-display absolute top-5 left-6 text-2xl tracking-[0.4em] text-ink">LUXÉ</span>
            <span className="absolute right-6 bottom-5 text-[10px] tracking-[0.3em] text-ink/70 uppercase">Gift card</span>
          </div>
          <IconGift className="mb-4 text-gold" width={28} height={28} />
          <p className="eyebrow mb-3">{t.home.giftEyebrow}</p>
          <h3 className="font-display text-4xl md:text-5xl">{t.home.giftTitle}</h3>
          <p className="mt-3 max-w-sm text-ivory/60">{t.home.giftText}</p>
          <span className="label mt-6 text-gold">{t.home.giftCta} →</span>
        </Link>
      </Reveal>
      <Reveal delay={0.1}>
        <Link href="/stores" className="group relative flex aspect-[5/4] flex-col justify-end overflow-hidden p-8 md:p-12">
          <Image src="/editorial/heritage.jpg" alt="" fill sizes="50vw" className="object-cover brightness-50 transition-transform duration-[1.6s] ease-[var(--ease-luxe)] group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
          <div className="relative">
            <IconPin className="mb-4 text-gold" width={28} height={28} />
            <p className="eyebrow mb-3">{t.home.storesEyebrow}</p>
            <h3 className="font-display text-4xl md:text-5xl">{t.home.storesTitle}</h3>
            <p className="mt-3 max-w-sm text-ivory/70">{t.home.storesText}</p>
            <span className="label mt-6 inline-block text-gold">{t.home.storesCta} →</span>
          </div>
        </Link>
      </Reveal>
    </section>
  );
}

export function Newsletter() {
  const { t } = useI18n();
  return (
    <section className="relative overflow-hidden border-t border-gold/10 py-28 md:py-36">
      <div className="absolute inset-0 bg-[radial-gradient(50%_60%_at_50%_100%,rgba(200,168,107,.12),transparent)]" />
      <div className="relative mx-auto max-w-3xl px-6 text-center">
        <p className="eyebrow mb-6">{t.home.newsEyebrow}</p>
        <SplitText as="h2" text={t.home.newsTitle} className="font-display text-[clamp(2.4rem,5vw,4.4rem)] leading-none" />
        <p className="mx-auto mt-6 max-w-md text-ivory/60">{t.home.newsText}</p>
        <div className="mx-auto mt-10 max-w-xl text-left"><NewsletterForm /></div>
      </div>
    </section>
  );
}
