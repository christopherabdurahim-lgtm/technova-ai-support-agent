"use client";
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

type Tag = "h1" | "h2" | "h3" | "p" | "div" | "span";

/**
 * Staggered line/word reveal driven by ScrollTrigger. Text is split into words
 * at render time (server-safe) and each word slides up from a mask.
 */
export function SplitReveal({
  text, as: Comp = "h2", className, delay = 0, stagger = 0.045, start = "top 88%", immediate = false,
}: { text: string; as?: Tag; className?: string; delay?: number; stagger?: number; start?: string; immediate?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const words = ref.current?.querySelectorAll("[data-word]");
      if (!words?.length) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo(
        words,
        { yPercent: 115, rotate: 4 },
        {
          yPercent: 0, rotate: 0, duration: 1.25, stagger, delay, ease: "expo.out",
          scrollTrigger: immediate ? undefined : { trigger: ref.current, start, once: true },
        },
      );
    },
    { scope: ref },
  );
  const lines = text.split("\n");
  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Comp ref={ref as any} className={className} aria-label={text.replace(/\n/g, " ")}>
      {lines.map((line, li) => (
        <span key={li} aria-hidden className="block">
          {line.split(" ").map((w, i) => (
            <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
              <span data-word className="inline-block will-change-transform">{w}</span>
              {i < line.split(" ").length - 1 && "\u00A0"}
            </span>
          ))}
        </span>
      ))}
    </Comp>
  );
}

/** Fade/slide children up when they enter the viewport. */
export function FadeIn({ children, className, delay = 0, y = 40, stagger = 0.08, selector }: {
  children: React.ReactNode; className?: string; delay?: number; y?: number; stagger?: number; selector?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (!ref.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const targets = selector ? ref.current.querySelectorAll(selector) : [ref.current];
      gsap.fromTo(targets, { y, opacity: 0 }, {
        y: 0, opacity: 1, duration: 1.2, delay, stagger, ease: "expo.out",
        scrollTrigger: { trigger: ref.current, start: "top 90%", once: true },
      });
    },
    { scope: ref },
  );
  return <div ref={ref} className={cn(className)}>{children}</div>;
}

/** Vertical parallax for its child (e.g. an image inside an overflow-hidden frame). */
export function Parallax({ children, className, amount = 12 }: { children: React.ReactNode; className?: string; amount?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (!ref.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo(ref.current, { yPercent: -amount }, {
        yPercent: amount, ease: "none",
        scrollTrigger: { trigger: ref.current.parentElement, start: "top bottom", end: "bottom top", scrub: true },
      });
    },
    { scope: ref },
  );
  return <div ref={ref} className={cn("will-change-transform", className)}>{children}</div>;
}
