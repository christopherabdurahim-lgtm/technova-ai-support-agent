"use client";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useI18n } from "../providers";
import { useRenderTier } from "@/three/useWebGL";
import { IconArrow } from "../icons";

gsap.registerPlugin(ScrollTrigger);
const HeroScene = dynamic(() => import("@/three/HeroScene"), { ssr: false });
const ease = [0.22, 1, 0.36, 1] as const;

function Letters({ text, delay, className }: { text: string; delay: number; className?: string }) {
  return (
    <span className={className} aria-hidden>
      {text.split("").map((c, i) => (
        <span key={i} className="inline-block overflow-hidden align-bottom">
          <motion.span className="inline-block" initial={{ y: "105%", opacity: 0 }} animate={{ y: "0%", opacity: 1 }} transition={{ duration: 1.3, delay: delay + i * 0.035, ease }}>
            {c === " " ? "\u00a0" : c}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

export function Hero() {
  const { t } = useI18n();
  const tier = useRenderTier();
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);
  const root = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  // Pause the WebGL loop when the hero leaves the viewport.
  useEffect(() => {
    if (!root.current) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { threshold: 0.02 });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);

  // Cinematic scroll-out: copy lifts away, the bottle stage recedes.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const st = { trigger: root.current, start: "top top", end: "bottom top", scrub: true };
      gsap.to(content.current, { yPercent: -35, opacity: 0, ease: "none", scrollTrigger: st });
      gsap.to(stage.current, { scale: 0.86, yPercent: 12, opacity: 0.25, ease: "none", scrollTrigger: st });
    }, root);
    return () => ctx.revert();
  }, []);

  const webgl = tier === "high" || tier === "low";

  return (
    <section ref={root} className="relative h-[100svh] min-h-[640px] overflow-hidden" aria-label="LUXÉ">
      {/* Atmosphere */}
      <div className="absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_55%,#3a2a1a_0%,#140f0b_45%,#0a0908_80%)]" />
      <motion.div className="absolute inset-0 bg-[radial-gradient(40%_40%_at_70%_30%,rgba(90,18,34,.45),transparent_70%)]" animate={{ opacity: [0.6, 1, 0.6] }} transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }} />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink to-transparent" />

      <div ref={stage} className="absolute inset-0">
        {/* Fallback / poster — also the LCP image while WebGL boots */}
        <motion.div
          className="absolute inset-0 flex items-center justify-center"
          initial={{ opacity: 0, scale: 0.94, y: 40 }}
          animate={{ opacity: ready ? 0 : 1, scale: 1, y: 0 }}
          transition={{ duration: ready ? 1.2 : 1.8, ease }}
        >
          <div className="relative mt-[8vh] h-[62vh] w-[50vh] max-w-[80vw] md:mt-0">
            <Image src="/hero-bottle.webp" alt="" fill priority sizes="(max-width: 768px) 80vw, 50vh" className={tier === "none" ? "float-slow object-contain" : "object-contain"} />
          </div>
        </motion.div>
        {webgl && (
          <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: ready ? 1 : 0 }} transition={{ duration: 1.6 }} aria-hidden>
            <HeroScene quality={tier} active={active} onReady={() => setReady(true)} />
          </motion.div>
        )}
      </div>

      {/* Copy */}
      <div ref={content} className="pointer-events-none relative z-10 mx-auto flex h-full max-w-[1600px] flex-col justify-between px-6 pt-32 pb-10 md:px-10 md:pt-36 md:pb-14">
        <motion.p className="eyebrow text-center md:text-left" initial={{ opacity: 0, letterSpacing: "0.8em" }} animate={{ opacity: 1, letterSpacing: "0.38em" }} transition={{ duration: 2, delay: 0.4, ease }}>
          {t.hero.eyebrow}
        </motion.p>

        <div className="flex flex-col items-center gap-8 md:flex-row md:items-end md:justify-between">
          <h1 className="font-display text-center text-[clamp(3.2rem,10.5vw,10.5rem)] leading-[0.86] tracking-[-0.02em] md:text-left" aria-label={`${t.hero.title1} ${t.hero.title2}`}>
            <Letters text={t.hero.title1} delay={0.9} className="block" />
            <Letters text={t.hero.title2} delay={1.3} className="text-gold-gradient block italic md:pl-[0.6em]" />
          </h1>
          <div className="pointer-events-auto flex max-w-sm flex-col items-center gap-7 md:items-end md:pb-4">
            <motion.p className="text-center text-[15px] leading-relaxed text-ivory/70 md:text-right" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, delay: 2.1, ease }}>
              {t.hero.subtitle}
            </motion.p>
            <motion.div className="flex flex-col gap-3 sm:flex-row" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, delay: 2.35, ease }}>
              <Link href="/collection" className="btn btn-gold" data-testid="hero-explore">{t.hero.explore}</Link>
              <Link href="/finder" className="btn btn-ghost">{t.hero.discover} <IconArrow width={16} /></Link>
            </motion.div>
          </div>
        </div>

        <motion.div className="hidden items-center gap-4 self-center md:flex" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3 }}>
          <span className="label text-ivory/40">{t.hero.scroll}</span>
          <span className="relative h-12 w-px overflow-hidden bg-ivory/10"><span className="scroll-cue absolute inset-0 bg-gold" /></span>
        </motion.div>
      </div>
    </section>
  );
}
