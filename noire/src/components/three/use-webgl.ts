"use client";
import { useEffect, useState } from "react";

export type GLSupport = "pending" | "full" | "lite" | "none";

/** Decide how much 3D the device should render. */
export function useWebGLSupport(): GLSupport {
  const [state, setState] = useState<GLSupport>("pending");
  useEffect(() => {
    try {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      if (!gl || reduced) return setState("none");
      const mobile = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
      const lowMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
      setState(mobile || (lowMemory !== undefined && lowMemory <= 4) ? "lite" : "full");
    } catch {
      setState("none");
    }
  }, []);
  return state;
}

/** True while the element is on screen — used to pause offscreen canvases. */
export function useInViewport<T extends Element>(ref: React.RefObject<T | null>, margin = "100px") {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: margin });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref, margin]);
  return visible;
}
