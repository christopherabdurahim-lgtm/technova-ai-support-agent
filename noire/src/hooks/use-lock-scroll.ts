"use client";
import { useEffect } from "react";
import { getLenis } from "@/components/providers/smooth-scroll";

export function useLockScroll(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const lenis = getLenis();
    lenis?.stop();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && document.dispatchEvent(new CustomEvent("noire:escape"));
    window.addEventListener("keydown", onKey);
    return () => {
      lenis?.start();
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [locked]);
}

export function useEscape(handler: () => void, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const fn = () => handler();
    document.addEventListener("noire:escape", fn);
    return () => document.removeEventListener("noire:escape", fn);
  }, [handler, active]);
}
