"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowDownRight, ArrowRight } from "lucide-react";
import { gsap, useGSAP } from "@/lib/gsap";
import { Magnetic } from "@/components/motion/magnetic";
import { useInViewport, useWebGLSupport } from "@/components/three/use-webgl";

const HeroScene = dynamic(() => import("@/components/three/hero-scene"), { ssr: false });

const WORDS = ["Wear", "your", "identity."];

export function Hero({ primary, accent, campaignImage, collectionHref, collectionName }: {
  primary: string; accent: string; campaignImage: string; collectionHref: string; collectionName: string;
}) {
  const root = useRef<HTMLElement>(null);
  const gl = useWebGLSupport();
  const visible = useInViewport(root);
  const [intro, setIntro] = useState<"pending" | "playing" | "done">("pending");
  const ran = useRef(false);

  // Cinematic loader on the first visit of a session.
  useEffect(() => {
    const seen = sessionStorage.getItem("noire-intro");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setIntro(seen || reduced ? "done" : "playing");
    sessionStorage.setItem("noire-intro", "1");
  }, []);

  useGSAP(
    () => {
      if (intro === "pending" || ran.current) return;
      ran.current = true;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
      if (intro === "playing") {
        const counter = { v: 0 };
        tl.to(counter, {
          v: 100, duration: 1.5, ease: "power2.inOut",
          onUpdate: () => { const el = document.querySelector("[data-count]"); if (el) el.textContent = String(Math.round(counter.v)).padStart(3, "0"); },
        })
          .to(document.querySelector("[data-loader-line]"), { scaleX: 1, duration: 1.5, ease: "power2.inOut" }, 0)
          .to(document.querySelector("[data-loader]"), { clipPath: "inset(0 0 100% 0)", duration: 1.1, ease: "expo.inOut" }, "+=0.1")
          .set(document.querySelector("[data-loader]"), { display: "none" });
      }
      if (reduced) return;
      tl.fromTo("[data-hero-char]", { yPercent: 120, rotate: 6 }, { yPercent: 0, rotate: 0, duration: 1.6, stagger: 0.03 }, intro === "playing" ? "-=0.75" : 0.1)
        .fromTo("[data-hero-campaign]", { clipPath: "inset(100% 0 0 0)", scale: 1.15 }, { clipPath: "inset(0% 0 0 0)", scale: 1, duration: 1.8 }, "<0.2")
        .fromTo("[data-hero-fade]", { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2, stagger: 0.08 }, "<0.4");

      // Scroll: words drift apart at different speeds, campaign parallax.
      const st = { trigger: root.current, start: "top top", end: "bottom top", scrub: true };
      gsap.to("[data-hero-line='0']", { xPercent: -18, ease: "none", scrollTrigger: st });
      gsap.to("[data-hero-line='1']", { xPercent: 14, ease: "none", scrollTrigger: st });
      gsap.to("[data-hero-line='2']", { xPercent: -8, ease: "none", scrollTrigger: st });
      gsap.to("[data-hero-campaign-img]", { yPercent: 18, ease: "none", scrollTrigger: st });
      gsap.to("[data-hero-content]", { opacity: 0, y: -80, ease: "none", scrollTrigger: { ...st, end: "70% top" } });
    },
    { scope: root, dependencies: [intro] },
  );

  return (
    <section ref={root} className="relative h-[100svh] min-h-[640px] overflow-hidden" aria-label="Wear your identity">
      {/* atmosphere */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_70%_40%,color-mix(in_oklab,var(--brand-primary)_28%,transparent),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_10%_90%,color-mix(in_oklab,var(--brand-accent)_14%,transparent),transparent_70%)]" />

      {/* 3D */}
      <div className="absolute inset-0">
        {(gl === "full" || gl === "lite") && <HeroScene quality={gl} active={visible} primary={primary} accent={accent} />}
      </div>

      {/* campaign frame */}
      <div data-hero-campaign className="absolute bottom-[9%] right-[5%] hidden aspect-[3/4] w-[min(15vw,250px)] lg:block overflow-hidden rounded-[999px_999px_1.25rem_1.25rem]" style={{ clipPath: "inset(100% 0 0 0)" }}>
        <div data-hero-campaign-img className="absolute -inset-y-[12%] inset-x-0">
          <Image src={campaignImage} alt="NOIRÉ campaign — Nocturne" fill priority sizes="250px" className="object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-primary/50 via-transparent mix-blend-multiply" />
        <span className="absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[0.58rem] uppercase tracking-[0.25em]">Campaign · AW26</span>
      </div>

      {/* type */}
      <div data-hero-content className="container-x pointer-events-none relative flex h-full flex-col justify-end pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-32 md:justify-center md:pb-0">
        <h1 className="display pointer-events-none select-none whitespace-nowrap text-[clamp(3.3rem,17vw,7rem)] uppercase leading-[0.86] tracking-[-0.03em] md:text-[clamp(5rem,11vw,13rem)]">
          {WORDS.map((w, li) => (
            <span key={w} data-hero-line={li} className={`block overflow-hidden pb-[0.04em] ${li === 1 ? "pl-[12vw] md:pl-[9vw]" : ""} ${li === 2 ? "italic text-primary" : ""}`}>
              {w.split("").map((c, ci) => (
                <span key={ci} data-hero-char className="inline-block will-change-transform" style={intro === "pending" ? { transform: "translateY(120%)" } : undefined}>
                  {c}
                </span>
              ))}
            </span>
          ))}
        </h1>
        <div className="pointer-events-auto mt-8 flex flex-col gap-6 md:mt-10 md:flex-row md:items-end md:gap-12">
          <p data-hero-fade className="max-w-sm text-sm leading-relaxed text-smoke md:text-base" style={{ opacity: 0 }}>
            After-dark luxury, cut in Paris. Leather that absorbs the light, silk that holds it — pieces for the ones who own the night.
          </p>
          <div data-hero-fade className="flex flex-wrap items-center gap-3" style={{ opacity: 0 }}>
            <Magnetic>
              <Link href="/shop" className="btn btn-primary" data-testid="hero-shop">
                Shop the collection <ArrowRight className="size-4" />
              </Link>
            </Magnetic>
            <Magnetic>
              <Link href={collectionHref} className="btn btn-ghost">Discover {collectionName}</Link>
            </Magnetic>
          </div>
        </div>
      </div>

      <div data-hero-fade className="pointer-events-none absolute bottom-8 right-[calc(5%+min(15vw,250px)+2.5rem)] hidden flex-col items-center gap-3 lg:flex" style={{ opacity: 0 }}>
        <span className="eyebrow !text-[0.55rem]">Scroll</span>
        <span className="relative h-12 w-px overflow-hidden bg-line"><span className="absolute inset-x-0 top-0 h-1/2 bg-bone motion-safe:animate-pulse" /></span>
      </div>
      <ArrowDownRight aria-hidden className="absolute right-6 top-28 hidden size-6 text-smoke md:block" strokeWidth={1} />

      {/* loader */}
      {intro === "playing" && createPortal(
        <div data-loader className="fixed inset-0 z-[120] flex flex-col justify-between bg-ink p-6 md:p-10" style={{ clipPath: "inset(0 0 0% 0)" }}>
          <div className="flex justify-between">
            <span className="font-display text-2xl tracking-[0.18em]">NOIRÉ</span>
            <span className="eyebrow">Maison · Paris</span>
          </div>
          <div>
            <span data-count className="font-display text-[22vw] leading-none tabular-nums md:text-[14vw]">000</span>
            <div className="mt-4 h-px w-full bg-line"><div data-loader-line className="h-px origin-left scale-x-0 bg-gradient-to-r from-primary to-accent" /></div>
          </div>
        </div>,
        document.body,
      )}
    </section>
  );
}
