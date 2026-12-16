"use client";
import Image from "next/image";
import { useEffect, useRef, type ReactNode } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cn } from "@/lib/format";

gsap.registerPlugin(ScrollTrigger);
const ease = [0.22, 1, 0.36, 1] as const;

export function Reveal({ children, delay = 0, y = 40, className = "", once = true }: { children: ReactNode; delay?: number; y?: number; className?: string; once?: boolean }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once, margin: "-10% 0px" }} transition={{ duration: 1.1, delay, ease }}>
      {children}
    </motion.div>
  );
}

/** Line-masked word reveal for editorial headlines. */
export function SplitText({ text, className = "", delay = 0, stagger = 0.06, as: Tag = "span", immediate = false }: { text: string; className?: string; delay?: number; stagger?: number; as?: "span" | "h1" | "h2" | "h3" | "p"; immediate?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-8% 0px" });
  const show = immediate || inView;
  const words = text.split(" ");
  return (
    <Tag ref={ref as never} className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          <motion.span className="inline-block" initial={{ y: "110%", rotate: 4 }} animate={show ? { y: "0%", rotate: 0 } : {}} transition={{ duration: 1.2, delay: delay + i * stagger, ease }}>
            {w}
            {i < words.length - 1 ? "\u00a0" : ""}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

/** Image that drifts against scroll (GSAP ScrollTrigger scrub) and unveils with a clip-path wipe. */
export function ParallaxImage({ src, alt, className = "", strength = 12, priority = false, sizes = "100vw", imgClassName = "" }: { src: string; alt: string; className?: string; strength?: number; priority?: boolean; sizes?: string; imgClassName?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || !wrap.current || !inner.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(inner.current, { yPercent: -strength }, { yPercent: strength, ease: "none", scrollTrigger: { trigger: wrap.current, start: "top bottom", end: "bottom top", scrub: true } });
      gsap.fromTo(wrap.current, { clipPath: "inset(18% 8% 18% 8%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "power3.out", duration: 1.6, scrollTrigger: { trigger: wrap.current, start: "top 85%" } });
    });
    return () => ctx.revert();
  }, [reduced, strength]);
  return (
    <div ref={wrap} className={cn("relative overflow-hidden", className)}>
      <div ref={inner} className="absolute inset-[-14%_0]">
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={cn("object-cover", imgClassName)} />
      </div>
    </div>
  );
}

export function SectionHeading({ eyebrow, title, className = "", align = "left" }: { eyebrow: string; title: string; className?: string; align?: "left" | "center" }) {
  return (
    <div className={cn(align === "center" && "text-center", className)}>
      <Reveal y={16}><p className="eyebrow mb-5">{eyebrow}</p></Reveal>
      <SplitText as="h2" text={title} className="font-display text-[clamp(2.4rem,5.5vw,4.8rem)] leading-[0.98]" />
    </div>
  );
}
