"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { useInViewport, useWebGLSupport } from "@/components/three/use-webgl";
import type { LookItem } from "@/components/three/lookbook-scene";

const LookbookScene = dynamic(() => import("@/components/three/lookbook-scene"), { ssr: false });

export function Lookbook({ items, title, href }: { items: LookItem[]; title: string; href: string }) {
  const root = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const label = useRef<HTMLSpanElement>(null);
  const index = useRef<HTMLSpanElement>(null);
  const router = useRouter();
  const gl = useWebGLSupport();
  const visible = useInViewport(root, "200px");

  useGSAP(
    () => {
      if (gl !== "full" && gl !== "lite") return;
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: `+=${items.length * 22}%`,
        pin: true,
        scrub: true,
        onUpdate: (self) => {
          progress.current = self.progress;
          const i = Math.round(self.progress * (items.length - 1));
          if (label.current) label.current.textContent = items[i]?.name ?? "";
          if (index.current) index.current.textContent = String(i + 1).padStart(2, "0");
        },
      });
      gsap.fromTo("[data-lb-fade]", { opacity: 0, y: 30 }, { opacity: 1, y: 0, stagger: 0.1, scrollTrigger: { trigger: root.current, start: "top 70%", once: true } });
    },
    { scope: root, dependencies: [gl] },
  );

  if (gl === "none") {
    return (
      <section className="py-24" aria-label={title}>
        <div className="container-x mb-10 flex items-end justify-between">
          <h2 className="display text-5xl md:text-7xl">{title}</h2>
          <Link href={href} className="link-underline text-sm">View all</Link>
        </div>
        <div className="hide-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-[clamp(1.1rem,4vw,3.5rem)]">
          {items.map((it) => (
            <Link key={it.slug} href={`/product/${it.slug}`} className="relative aspect-[4/5] w-[70vw] shrink-0 snap-center overflow-hidden rounded-2xl md:w-[24vw]">
              <Image src={it.image} alt={it.name} fill sizes="(min-width:768px) 24vw, 70vw" className="object-cover" />
            </Link>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section ref={root} className="relative h-[100svh] overflow-hidden" aria-label={title} data-cursor="drag" data-cursor-label="Scroll">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,color-mix(in_oklab,var(--brand-primary)_18%,transparent),transparent_70%)]" />
      <div className="absolute inset-0">
        {gl !== "pending" && (
          <Suspense fallback={null}>
            <LookbookScene items={items} progress={progress} active={visible} quality={gl} onSelect={(slug) => router.push(`/product/${slug}`)} />
          </Suspense>
        )}
      </div>
      <div className="container-x pointer-events-none relative flex h-full flex-col justify-between py-24 md:py-28">
        <div className="flex items-start justify-between">
          <div data-lb-fade>
            <p className="eyebrow">The lookbook · 3D</p>
            <h2 className="display mt-3 text-5xl md:text-8xl">{title}</h2>
          </div>
          <p data-lb-fade className="hidden max-w-[16rem] text-right text-sm text-smoke md:block">Scroll to turn the carousel. Click any look to open it.</p>
        </div>
        <div data-lb-fade className="flex items-end justify-between gap-6">
          <p className="font-display text-3xl md:text-5xl">
            <span ref={index} className="mr-4 font-mono text-sm text-primary">01</span>
            <span ref={label}>{items[0]?.name}</span>
          </p>
          <Link href={href} className="btn btn-ghost pointer-events-auto hidden sm:inline-flex">Shop the edit</Link>
        </div>
      </div>
    </section>
  );
}
