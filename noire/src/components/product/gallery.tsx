"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useRef, useState } from "react";
import { Box, Expand, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useWebGLSupport } from "@/components/three/use-webgl";
import { useEscape, useLockScroll } from "@/hooks/use-lock-scroll";
import { cn } from "@/lib/utils";

const ProductViewer = dynamic(() => import("@/components/three/product-viewer"), {
  ssr: false,
  loading: () => <div className="skeleton absolute inset-0" />,
});

export function ProductGallery({ images, name, primary, accent }: { images: string[]; name: string; primary: string; accent: string }) {
  const gl = useWebGLSupport();
  const [mode, setMode] = useState<"photo" | "3d">("photo");
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState<number | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  useLockScroll(zoom !== null);
  useEscape(() => setZoom(null), zoom !== null);
  const can3d = gl === "full" || gl === "lite";

  const onScroll = () => {
    const el = strip.current;
    if (!el) return;
    setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <div className="relative">
      {/* mode switch */}
      {can3d && (
        <div className="absolute left-3 top-3 z-10 flex rounded-full bg-ink/60 p-1 backdrop-blur-md md:left-4 md:top-4">
          <button onClick={() => setMode("photo")} aria-pressed={mode === "photo"} className={cn("rounded-full px-3.5 py-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.16em] transition", mode === "photo" && "bg-bone text-ink")}>Photos</button>
          <button onClick={() => setMode("3d")} aria-pressed={mode === "3d"} className={cn("flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.16em] transition", mode === "3d" && "bg-bone text-ink")} data-testid="view-3d">
            <Box className="size-3" /> 3D view
          </button>
        </div>
      )}

      {mode === "3d" && can3d ? (
        <div className="relative aspect-[4/5] overflow-hidden rounded-[1.4rem] bg-[radial-gradient(ellipse_at_center,color-mix(in_oklab,var(--brand-primary)_22%,transparent),transparent_70%)] md:sticky md:top-28 md:h-[calc(100svh-8rem)] md:aspect-auto" data-cursor="drag">
          <ProductViewer image={images[0]} back={images[1]} primary={primary} accent={accent} />
          <p className="pointer-events-none absolute inset-x-0 bottom-5 text-center font-mono text-[0.6rem] uppercase tracking-[0.25em] text-smoke">Drag to rotate</p>
        </div>
      ) : (
        <>
          {/* mobile: swipe carousel */}
          <div className="relative md:hidden">
            <div ref={strip} onScroll={onScroll} className="hide-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-[1.2rem]">
              {images.map((src, i) => (
                <button key={src} onClick={() => setZoom(i)} className="relative aspect-[4/5] w-full shrink-0 snap-center" aria-label={`Open image ${i + 1} of ${images.length}`}>
                  <Image src={src} alt={`${name} — view ${i + 1}`} fill priority={i === 0} sizes="100vw" className="object-cover" />
                </button>
              ))}
            </div>
            {images.length > 1 && (
              <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5">
                {images.map((_, i) => <span key={i} className={cn("h-1 rounded-full bg-bone transition-all", i === index ? "w-6" : "w-1.5 opacity-40")} />)}
              </div>
            )}
          </div>
          {/* desktop: editorial stack */}
          <div className="hidden gap-4 md:grid">
            {images.map((src, i) => (
              <button key={src} onClick={() => setZoom(i)} className={cn("group relative overflow-hidden rounded-[1.4rem] bg-panel", i === 0 ? "aspect-[4/5]" : "aspect-[4/5]")} data-cursor="view" data-cursor-label="Zoom" aria-label={`Zoom image ${i + 1}`}>
                <Image src={src} alt={`${name} — view ${i + 1}`} fill priority={i === 0} sizes="(min-width:1024px) 55vw, 50vw" className="object-cover transition duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]" />
                <span className="absolute bottom-4 right-4 grid size-10 place-items-center rounded-full bg-ink/50 opacity-0 backdrop-blur-md transition group-hover:opacity-100"><Expand className="size-4" /></span>
              </button>
            ))}
          </div>
        </>
      )}

      <AnimatePresence>
        {zoom !== null && (
          <motion.div className="fixed inset-0 z-[90] bg-ink" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Image viewer">
            <button onClick={() => setZoom(null)} aria-label="Close" className="absolute right-4 top-4 z-10 grid size-12 place-items-center rounded-full border border-line bg-ink/60 backdrop-blur"><X className="size-5" /></button>
            <div className="hide-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto" ref={(el) => { if (el) el.scrollLeft = el.clientWidth * zoom; }}>
              {images.map((src, i) => (
                <div key={src} className="relative h-full w-full shrink-0 snap-center">
                  <Image src={src} alt={`${name} — view ${i + 1}`} fill sizes="100vw" quality={85} className="object-contain" />
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
