"use client";
import { useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { useI18n } from "../providers";
import { cn } from "@/lib/format";
import type { Product } from "@/lib/types";

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * Interactive olfactory pyramid. Layers rise in sequence (top → heart → base) when
 * scrolled into view; hovering or selecting a layer focuses its notes.
 */
export function FragrancePyramid({ product }: { product: Product }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  const [active, setActive] = useState<0 | 1 | 2 | null>(null);
  const layers = [
    { key: "top", title: t.product.top, hint: t.product.topHint, notes: product.notes.top, color: "#e8d6a8" },
    { key: "heart", title: t.product.heart, hint: t.product.heartHint, notes: product.notes.heart, color: "#c8a86b" },
    { key: "base", title: t.product.base, hint: t.product.baseHint, notes: product.notes.base, color: "#8a6a45" },
  ] as const;
  // Trapezoid bands of a 300×260 triangle.
  const bands = ["150,8 200,92 100,92", "98,96 202,96 252,176 48,176", "46,180 254,180 296,256 4,256"];

  return (
    <div ref={ref} className="grid items-center gap-12 md:grid-cols-[minmax(260px,380px)_1fr] md:gap-20">
      <svg viewBox="0 0 300 260" className="w-full max-w-[380px] justify-self-center" role="img" aria-label={t.product.notes}>
        <defs>
          {layers.map((l, i) => (
            <linearGradient key={l.key} id={`pg${i}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={l.color} stopOpacity="0.95" />
              <stop offset="1" stopColor={l.color} stopOpacity="0.35" />
            </linearGradient>
          ))}
        </defs>
        {[...bands].reverse().map((pts, ri) => {
          const i = (2 - ri) as 0 | 1 | 2;
          return (
            <motion.polygon
              key={i}
              points={pts}
              fill={`url(#pg${i})`}
              stroke="#c8a86b"
              strokeOpacity={0.5}
              strokeWidth={0.6}
              initial={{ opacity: 0, y: 30 }}
              animate={inView ? { opacity: active === null || active === i ? 1 : 0.25, y: 0 } : {}}
              transition={{ duration: 1.1, delay: inView && active === null ? 0.2 + ri * 0.35 : 0, ease }}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onClick={() => setActive(active === i ? null : i)}
              className="cursor-pointer"
            />
          );
        })}
        {inView && (
          <motion.line x1="150" y1="0" x2="150" y2="260" stroke="#f5f0e7" strokeOpacity="0.15" strokeDasharray="2 4" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2, delay: 1.2 }} />
        )}
      </svg>

      <ol className="space-y-8">
        {layers.map((l, i) => (
          <motion.li
            key={l.key}
            initial={{ opacity: 0, x: 40 }}
            animate={inView ? { opacity: active === null || active === i ? 1 : 0.35, x: 0 } : {}}
            transition={{ duration: 1, delay: inView && active === null ? 0.5 + i * 0.35 : 0, ease }}
            onMouseEnter={() => setActive(i as 0 | 1 | 2)}
            onMouseLeave={() => setActive(null)}
            className="border-l pl-6"
            style={{ borderColor: l.color }}
          >
            <div className="flex items-baseline gap-4">
              <span className="font-display text-3xl text-gold/50 tabular-nums">0{i + 1}</span>
              <div>
                <h3 className="font-display text-2xl md:text-3xl">{l.title}</h3>
                <p className="text-xs tracking-wide text-ivory/45">{l.hint}</p>
              </div>
            </div>
            <ul className="mt-4 flex flex-wrap gap-2">
              {l.notes.map((n, j) => (
                <motion.li key={n} initial={{ opacity: 0, y: 8 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ delay: 0.8 + i * 0.35 + j * 0.06 }} className={cn("rounded-full border px-3.5 py-1.5 text-[13px]", "border-ivory/15 bg-ivory/[0.03] text-ivory/85")}>
                  {n}
                </motion.li>
              ))}
            </ul>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}

export function Meter({ label, value }: { label: string; value: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  return (
    <div ref={ref}>
      <div className="mb-2 flex justify-between"><span className="label text-ivory/60">{label}</span><span className="text-xs text-ivory/40 tabular-nums">{value}/5</span></div>
      <div className="flex gap-1.5" role="meter" aria-valuemin={0} aria-valuemax={5} aria-valuenow={value} aria-label={label}>
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="h-1 flex-1 overflow-hidden bg-ivory/10">
            <motion.span className="block h-full bg-gradient-to-r from-gold-deep to-gold-light" initial={{ scaleX: 0 }} animate={inView && i < value ? { scaleX: 1 } : {}} style={{ originX: 0 }} transition={{ duration: 0.6, delay: 0.2 + i * 0.12 }} />
          </span>
        ))}
      </div>
    </div>
  );
}
