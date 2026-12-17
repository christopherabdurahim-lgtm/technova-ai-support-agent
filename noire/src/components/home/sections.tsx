"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { gsap, useGSAP } from "@/lib/gsap";
import type { ProductCard as Card } from "@/lib/catalog-shared";
import { ProductCard } from "@/components/product/product-card";
import { Parallax, SplitReveal } from "@/components/motion/reveal";
import { Magnetic } from "@/components/motion/magnetic";

export function Marquee({ items, reverse = false }: { items: string[]; reverse?: boolean }) {
  const row = [...items, ...items];
  return (
    <div className="relative overflow-hidden border-y border-line py-5" aria-hidden>
      <div className="marquee-track flex w-max gap-10" style={reverse ? { animationDirection: "reverse" } : undefined}>
        {[0, 1].map((k) => (
          <div key={k} className="flex shrink-0 items-center gap-10">
            {row.map((t, i) => (
              <span key={i} className="flex items-center gap-10 font-display text-3xl italic md:text-5xl">
                {t}
                <span className="inline-block size-2 rounded-full bg-accent" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Word-by-word illumination as the paragraph scrolls through the viewport. */
export function Manifesto({ text, signature }: { text: string; signature: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo("[data-mw]", { opacity: 0.12 }, {
        opacity: 1, stagger: 0.05, ease: "none",
        scrollTrigger: { trigger: ref.current, start: "top 75%", end: "bottom 45%", scrub: true },
      });
    },
    { scope: ref },
  );
  return (
    <section className="container-x py-28 md:py-44">
      <div ref={ref} className="mx-auto max-w-6xl">
        <p className="eyebrow mb-10 flex items-center gap-3"><span className="h-px w-10 bg-primary" />Manifesto</p>
        <p className="font-display text-[clamp(1.9rem,4.6vw,4.4rem)] leading-[1.08] tracking-[-0.01em]">
          {text.split(" ").map((w, i) => (
            <span key={i} data-mw className={w.startsWith("*") ? "italic text-primary" : ""}>
              {w.replace(/\*/g, "")}{" "}
            </span>
          ))}
        </p>
        <p className="mt-12 font-mono text-xs uppercase tracking-[0.25em] text-smoke">{signature}</p>
      </div>
    </section>
  );
}

/** Desktop: pinned horizontal rail. Mobile: native swipe with scroll-snap. */
export function FeaturedRail({ products, title, eyebrow }: { products: Card[]; title: string; eyebrow: string }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const el = track.current!;
        const distance = () => el.scrollWidth - window.innerWidth + 80;
        gsap.to(el, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: { trigger: section.current, start: "top top", end: () => `+=${distance()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true },
        });
      });
      return () => mm.revert();
    },
    { scope: section },
  );
  return (
    <section ref={section} className="relative overflow-hidden py-20 lg:flex lg:h-[100svh] lg:flex-col lg:justify-center lg:py-0">
      <div className="container-x mb-10 flex items-end justify-between gap-6 lg:mb-14">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <SplitReveal text={title} className="display mt-3 text-5xl md:text-7xl lg:text-8xl" />
        </div>
        <Link href="/shop" className="btn btn-ghost hidden md:inline-flex">View all <ArrowRight className="size-4" /></Link>
      </div>
      <div
        ref={track}
        className="hide-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-[clamp(1.1rem,4vw,3.5rem)] md:gap-6 lg:snap-none lg:overflow-visible"
      >
        {products.map((p, i) => (
          <div key={p.id} className="w-[72vw] shrink-0 snap-start sm:w-[42vw] lg:w-[22vw]">
            <ProductCard product={p} priority={i < 2} sizes="(min-width:1024px) 22vw, (min-width:640px) 42vw, 72vw" />
          </div>
        ))}
        <Link href="/shop" className="group flex w-[60vw] shrink-0 snap-start flex-col items-center justify-center gap-5 rounded-[1.1rem] border border-line sm:w-[36vw] lg:w-[18vw]">
          <span className="grid size-20 place-items-center rounded-full border border-line transition group-hover:border-primary group-hover:bg-primary">
            <ArrowUpRight className="size-6" />
          </span>
          <span className="font-display text-3xl">See everything</span>
        </Link>
      </div>
    </section>
  );
}

export function CollectionsShowcase({ collections }: { collections: { slug: string; name: string; tagline: string; description: string; image: string | null; count: number }[] }) {
  return (
    <section className="container-x py-24 md:py-32">
      <div className="mb-14 grid gap-6 md:grid-cols-2 md:items-end">
        <div>
          <p className="eyebrow">Collections</p>
          <SplitReveal text={"Three moods.\nOne identity."} className="display mt-3 text-5xl md:text-7xl" />
        </div>
        <p className="max-w-md text-smoke md:justify-self-end">Each collection is a chapter: a palette, a fabric story and a way of moving through the night.</p>
      </div>
      <div className="grid gap-5 md:grid-cols-12">
        {collections.slice(0, 3).map((c, i) => (
          <Link
            key={c.slug}
            href={`/collections/${c.slug}`}
            data-cursor="view"
            className={`group relative overflow-hidden rounded-[1.4rem] ${i === 0 ? "aspect-[4/5] md:col-span-7 md:row-span-2 md:aspect-auto md:min-h-[820px]" : "aspect-[4/3] md:col-span-5 md:aspect-auto md:min-h-[400px]"}`}
          >
            <Parallax className="absolute -inset-y-[10%] inset-x-0" amount={8}>
              {c.image && <Image src={c.image} alt={c.name} fill sizes={i === 0 ? "(min-width:768px) 58vw, 100vw" : "(min-width:768px) 42vw, 100vw"} className="object-cover transition duration-[1.6s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105" />}
            </Parallax>
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent" />
            <div className="absolute inset-0 bg-primary/0 mix-blend-color transition duration-700 group-hover:bg-primary/30" />
            <div className="absolute inset-x-6 bottom-6 flex items-end justify-between gap-4 md:inset-x-8 md:bottom-8">
              <div>
                <p className="eyebrow !text-bone/70">{c.tagline} · {c.count} pieces</p>
                <h3 className="mt-2 font-display text-4xl md:text-6xl">{c.name}</h3>
              </div>
              <span className="grid size-12 shrink-0 place-items-center rounded-full border border-bone/30 transition duration-500 group-hover:rotate-45 group-hover:border-accent group-hover:bg-accent group-hover:text-ink">
                <ArrowUpRight className="size-5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function CategoryIndex({ categories }: { categories: { slug: string; name: string; image: string | null; count: number }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const imgs = useRef<(HTMLDivElement | null)[]>([]);
  useGSAP(
    () => {
      if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches || !preview.current) return;
      const xTo = gsap.quickTo(preview.current, "x", { duration: 0.6, ease: "power3" });
      const yTo = gsap.quickTo(preview.current, "y", { duration: 0.6, ease: "power3" });
      const move = (e: PointerEvent) => {
        const r = ref.current!.getBoundingClientRect();
        xTo(e.clientX - r.left);
        yTo(e.clientY - r.top);
      };
      ref.current!.addEventListener("pointermove", move);
      return () => ref.current?.removeEventListener("pointermove", move);
    },
    { scope: ref },
  );
  const show = (i: number | null) => {
    if (!preview.current) return;
    gsap.to(preview.current, { scale: i === null ? 0 : 1, opacity: i === null ? 0 : 1, duration: 0.5, ease: "expo.out" });
    imgs.current.forEach((el, k) => el && gsap.to(el, { opacity: k === i ? 1 : 0, duration: 0.4 }));
  };
  return (
    <section className="container-x py-24">
      <p className="eyebrow mb-8">Shop by category</p>
      <div ref={ref} className="relative" onPointerLeave={() => show(null)}>
        <div ref={preview} className="pointer-events-none absolute left-0 top-0 z-10 hidden aspect-[4/5] w-64 -translate-x-1/2 -translate-y-1/2 scale-0 overflow-hidden rounded-2xl opacity-0 md:block">
          {categories.map((c, i) => (
            <div key={c.slug} ref={(el) => { imgs.current[i] = el; }} className="absolute inset-0 opacity-0">
              {c.image && <Image src={c.image} alt="" fill sizes="256px" className="object-cover" />}
            </div>
          ))}
        </div>
        <ul className="border-t border-line">
          {categories.map((c, i) => (
            <li key={c.slug} onPointerEnter={() => show(i)}>
              <Link href={`/shop?category=${c.slug}`} className="group flex items-center justify-between gap-6 border-b border-line py-5 transition-colors md:py-7">
                <span className="flex items-baseline gap-5">
                  <span className="font-mono text-xs text-mist">{String(i + 1).padStart(2, "0")}</span>
                  <span className="font-display text-4xl transition duration-500 group-hover:translate-x-3 group-hover:italic group-hover:text-primary md:text-7xl">{c.name}</span>
                </span>
                <span className="font-mono text-xs text-smoke">{c.count} pieces</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function EditorialSplit({ image, eyebrow, title, body, href, cta }: { image: string; eyebrow: string; title: string; body: string; href: string; cta: string }) {
  return (
    <section className="container-x grid items-center gap-12 py-24 md:grid-cols-2 md:gap-20 md:py-32">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.4rem]">
        <Parallax className="absolute -inset-y-[12%] inset-x-0" amount={10}>
          <Image src={image} alt="" fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />
        </Parallax>
        <div className="absolute inset-0 bg-gradient-to-tr from-primary/30 via-transparent to-accent/10 mix-blend-soft-light" />
      </div>
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <SplitReveal text={title} className="display mt-4 text-5xl md:text-7xl" />
        <p className="mt-8 max-w-md leading-relaxed text-smoke">{body}</p>
        <Magnetic className="mt-10 inline-block">
          <Link href={href} className="btn btn-primary">{cta} <ArrowRight className="size-4" /></Link>
        </Magnetic>
      </div>
    </section>
  );
}

export function Values({ items }: { items: { title: string; body: string }[] }) {
  return (
    <section className="container-x py-16">
      <div className="grid gap-px overflow-hidden rounded-[1.4rem] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {items.map((v, i) => (
          <div key={v.title} className="bg-ink p-8">
            <span className="font-mono text-xs text-primary">0{i + 1}</span>
            <h3 className="mt-6 font-display text-2xl">{v.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-smoke">{v.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ProductGridSection({ products, title, eyebrow, href }: { products: Card[]; title: string; eyebrow: string; href: string }) {
  return (
    <section className="container-x py-24">
      <div className="mb-12 flex items-end justify-between gap-6">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <SplitReveal text={title} className="display mt-3 text-5xl md:text-7xl" />
        </div>
        <Link href={href} className="link-underline shrink-0 text-sm">View all</Link>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-4 md:gap-x-6">
        {products.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  );
}

