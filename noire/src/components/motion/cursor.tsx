"use client";
import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";

/**
 * Custom cursor: a dot plus a lagging ring. Elements can set
 * data-cursor="view" | "drag" | "hide" and data-cursor-label="…" to morph it.
 * Only active on fine pointers (never on touch devices).
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;
    setEnabled(true);
    document.documentElement.classList.add("has-custom-cursor");
    return () => document.documentElement.classList.remove("has-custom-cursor");
  }, []);

  useEffect(() => {
    if (!enabled || !dot.current || !ring.current) return;
    const xDot = gsap.quickTo(dot.current, "x", { duration: 0.12, ease: "power3" });
    const yDot = gsap.quickTo(dot.current, "y", { duration: 0.12, ease: "power3" });
    const xRing = gsap.quickTo(ring.current, "x", { duration: 0.55, ease: "power3" });
    const yRing = gsap.quickTo(ring.current, "y", { duration: 0.55, ease: "power3" });
    let hovering: Element | null = null;

    let first = true;
    const move = (e: PointerEvent) => {
      if (first) { first = false; gsap.set([dot.current, ring.current], { x: e.clientX, y: e.clientY }); gsap.to([dot.current, ring.current], { opacity: 1, duration: 0.3 }); }
      xDot(e.clientX); yDot(e.clientY); xRing(e.clientX); yRing(e.clientY);
      const target = (e.target as Element | null)?.closest?.("[data-cursor], a, button, [role=button], input, textarea, select, label") ?? null;
      if (target === hovering) return;
      hovering = target;
      const mode = target?.getAttribute("data-cursor");
      const text = target?.getAttribute("data-cursor-label");
      const isField = target?.matches?.("input, textarea, select");
      setLabel(text ?? (mode === "drag" ? "Drag" : mode === "view" ? "View" : null));
      gsap.to(ring.current, {
        scale: text || mode === "view" || mode === "drag" ? 2.6 : target && !isField ? 1.6 : 1,
        backgroundColor: text || mode === "view" || mode === "drag" ? "rgba(155,92,255,0.9)" : "rgba(155,92,255,0)",
        borderColor: target ? "rgba(155,92,255,0.9)" : "rgba(243,239,233,0.45)",
        opacity: mode === "hide" || isField ? 0 : 1,
        duration: 0.45,
      });
      gsap.to(dot.current, { scale: target ? 0 : 1, duration: 0.3 });
    };
    const down = () => gsap.to(ring.current, { scale: "-=0.25", duration: 0.2 });
    const up = () => gsap.to(ring.current, { scale: "+=0.25", duration: 0.3 });
    const leave = () => gsap.to([dot.current, ring.current], { opacity: 0, duration: 0.3 });
    const enter = () => gsap.to([dot.current, ring.current], { opacity: 1, duration: 0.3 });

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    document.addEventListener("pointerleave", leave);
    document.addEventListener("pointerenter", enter);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.removeEventListener("pointerleave", leave);
      document.removeEventListener("pointerenter", enter);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[100]">
      <div ref={ring} style={{ opacity: 0 }} className="absolute left-0 top-0 -ml-5 -mt-5 flex size-10 items-center justify-center rounded-full border border-bone/45 mix-blend-normal will-change-transform">
        {label && <span className="font-mono text-[5px] font-medium uppercase tracking-[0.2em] text-white">{label}</span>}
      </div>
      <div ref={dot} style={{ opacity: 0 }} className="absolute left-0 top-0 -ml-[3px] -mt-[3px] size-1.5 rounded-full bg-bone will-change-transform" />
    </div>
  );
}
