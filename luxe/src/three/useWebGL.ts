"use client";
import { useEffect, useState } from "react";

export type Tier = "none" | "low" | "high";

/** Decides whether (and how richly) to render WebGL on this device. */
export function useRenderTier(): Tier | null {
  const [tier, setTier] = useState<Tier | null>(null);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let gl: WebGLRenderingContext | null = null;
    try {
      const c = document.createElement("canvas");
      gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    } catch {
      gl = null;
    }
    if (!gl || reduced) return setTier("none");
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const mobile = window.matchMedia("(max-width: 820px), (pointer: coarse)").matches;
    const weak = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4 || nav.connection?.saveData;
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : "";
    const software = /swiftshader|llvmpipe|software/i.test(renderer);
    setTier(mobile || weak || software ? "low" : "high");
  }, []);
  return tier;
}
