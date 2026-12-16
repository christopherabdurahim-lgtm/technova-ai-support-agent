"use client";
import Link from "next/link";
import Image from "next/image";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { minPrice, useCatalog, useI18n, useToast } from "./providers";
import { useShop } from "@/store/shop";
import { IconArrow } from "./icons";
import { cn } from "@/lib/format";
import type { Family, Product } from "@/lib/types";

type Answers = { gender?: string; style?: string; family?: Family; when?: string; setting?: string; intensity?: string; budget?: string };
const BUDGETS: Record<string, [number, number]> = { b1: [0, 2000000], b2: [2000000, 3500000], b3: [3500000, 5000000], b4: [0, Infinity] };
const ease = [0.22, 1, 0.36, 1] as const;

/** Transparent, explainable scoring against the live catalogue. */
export function scoreProduct(p: Product, a: Answers) {
  let s = 0;
  const max = 4 + 3 + 2 + 2 + 2 + 3;
  if (a.gender && a.gender !== "unisex" && p.gender !== a.gender && p.gender !== "unisex") return 0;
  if (a.family && p.families.includes(a.family)) s += p.families[0] === a.family ? 4 : 3;
  if (a.style === "any" || (a.style && p.segment === a.style)) s += 3;
  else if (a.style === "niche" && p.segment === "arabic") s += 1.5;
  if (a.when === "day" && (p.occasions.includes("day") || p.occasions.includes("office"))) s += 2;
  if (a.when === "evening" && p.occasions.includes("evening")) s += 2;
  if (a.when === "always" && p.occasions.length >= 3) s += 2;
  if (a.setting && p.occasions.includes(a.setting as never)) s += 2;
  if (a.setting === "always" && p.occasions.includes("day")) s += 2;
  const power = p.longevity + p.sillage;
  if ((a.intensity === "soft" && power <= 6) || (a.intensity === "moderate" && power >= 6 && power <= 8) || (a.intensity === "strong" && power >= 8)) s += 2;
  if (a.budget) {
    const [lo, hi] = BUDGETS[a.budget];
    const pr = minPrice(p);
    if (pr >= lo && pr <= hi) s += 3;
    else s -= 4;
  }
  return Math.max(0, s / max);
}

export function Finder() {
  const { t, price } = useI18n();
  const { products, brandOf } = useCatalog();
  const add = useShop((s) => s.addToCart);
  const toast = useToast();
  const [step, setStep] = useState(-1);
  const [a, setA] = useState<Answers>({});

  const steps: { q: string; key: keyof Answers; options: [string, string][]; extra?: { key: keyof Answers; options: [string, string][] } }[] = [
    { q: t.finder.q1, key: "gender", options: [["men", t.finder.forMe], ["women", t.finder.forHer], ["unisex", t.finder.forAll]], extra: { key: "style", options: [["designer", t.finder.designer], ["niche", t.finder.niche], ["arabic", t.finder.oud], ["any", t.finder.any]] } },
    { q: t.finder.q2, key: "family", options: (["fresh", "woody", "floral", "spicy", "sweet", "oriental"] as Family[]).map((f) => [f, t.family[f]]) },
    { q: t.finder.q3, key: "when", options: [["day", t.finder.daytime], ["evening", t.finder.evening], ["always", t.finder.always]] },
    { q: t.finder.q4, key: "setting", options: [["office", t.finder.office], ["special", t.finder.special], ["evening", t.finder.evening], ["always", t.finder.always]] },
    { q: t.finder.q5, key: "intensity", options: [["soft", t.finder.soft], ["moderate", t.finder.moderate], ["strong", t.finder.strong]] },
    { q: t.finder.q6, key: "budget", options: [["b1", t.finder.b1], ["b2", t.finder.b2], ["b3", t.finder.b3], ["b4", t.finder.b4]] },
  ];
  const done = step >= steps.length;
  const results = useMemo(
    () => (done ? products.map((p) => ({ p, s: scoreProduct(p, a) })).filter((x) => x.s > 0).sort((x, y) => y.s - x.s).slice(0, 3) : []),
    [done, products, a],
  );
  const cur = steps[step];
  const complete = cur && a[cur.key] && (!cur.extra || a[cur.extra.key]);

  const pick = (key: keyof Answers, v: string, autoAdvance: boolean) => {
    const next = { ...a, [key]: v };
    setA(next);
    if (autoAdvance) setTimeout(() => setStep((s) => s + 1), 380);
  };

  return (
    <div className="relative min-h-[100svh] overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_40%,rgba(90,18,34,.35),transparent_70%),radial-gradient(40%_40%_at_80%_80%,rgba(200,168,107,.12),transparent)]" />
      <div className="relative mx-auto flex min-h-[100svh] max-w-5xl flex-col px-6 pt-32 pb-20 md:pt-40">
        {step >= 0 && !done && (
          <div className="mb-14 flex items-center gap-4">
            <span className="font-display text-xl text-gold tabular-nums">0{step + 1}</span>
            <div className="h-px flex-1 bg-ivory/10"><motion.div className="h-full bg-gold" animate={{ width: `${((step + 1) / steps.length) * 100}%` }} transition={{ duration: 0.8, ease }} /></div>
            <span className="font-display text-xl text-ivory/30 tabular-nums">0{steps.length}</span>
          </div>
        )}
        <AnimatePresence mode="wait">
          {step === -1 && (
            <motion.div key="intro" className="flex flex-1 flex-col items-center justify-center text-center" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -30 }} transition={{ duration: 0.9, ease }}>
              <p className="eyebrow mb-6">{t.finder.eyebrow}</p>
              <h1 className="font-display text-[clamp(3rem,9vw,8rem)] leading-[0.9]">{t.finder.title}</h1>
              <p className="mt-8 max-w-md text-lg text-ivory/60">{t.finder.intro}</p>
              <button onClick={() => setStep(0)} className="btn btn-gold mt-12" data-testid="finder-start">{t.finder.start} <IconArrow width={16} /></button>
            </motion.div>
          )}
          {cur && (
            <motion.div key={step} className="flex-1" initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }} transition={{ duration: 0.7, ease }}>
              <h2 className="font-display mb-12 text-[clamp(2.2rem,5vw,4.2rem)] leading-tight">{cur.q}</h2>
              <Options options={cur.options} value={a[cur.key] as string} onPick={(v) => pick(cur.key, v, !cur.extra)} />
              {cur.extra && (
                <div className="mt-10">
                  <Options options={cur.extra.options} value={a[cur.extra.key] as string} onPick={(v) => pick(cur.extra!.key, v, false)} />
                </div>
              )}
              <div className="mt-14 flex items-center justify-between">
                <button onClick={() => setStep((s) => s - 1)} className="label text-ivory/50 hover:text-gold">← {t.finder.back}</button>
                <button onClick={() => setStep((s) => s + 1)} disabled={!complete} className="btn btn-ghost" data-testid="finder-next">{t.finder.next}</button>
              </div>
            </motion.div>
          )}
          {done && (
            <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }}>
              <p className="eyebrow mb-4 text-center">{t.finder.eyebrow}</p>
              <h2 className="font-display text-center text-[clamp(2.6rem,6vw,5.5rem)] leading-none">{t.finder.result}</h2>
              <p className="mt-5 text-center text-ivory/55">{t.finder.resultText}</p>
              <div className="mt-16 grid gap-6 md:grid-cols-3" data-testid="finder-results">
                {(results.length ? results : products.slice(0, 3).map((p) => ({ p, s: 0 }))).map(({ p, s }, i) => (
                  <motion.div key={p.id} initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.18, duration: 1.1, ease }} className={cn("group flex flex-col border border-ivory/10 bg-coal/70 p-5", i === 0 && "md:-translate-y-6 border-gold/40")}>
                    <Link href={`/product/${p.slug}`} className="product-stage relative block aspect-[4/5]" style={{ ["--tint" as string]: p.bottle.liquid }}>
                      <Image src={p.images[0]} alt={p.name} fill sizes="33vw" className="object-contain p-4 transition-transform duration-1000 group-hover:scale-105" />
                      {s > 0 && <span className="absolute top-3 left-3 bg-gold px-2 py-1 text-[10px] tracking-[0.15em] text-ink uppercase">{Math.round(s * 100)}% {t.finder.match}</span>}
                    </Link>
                    <p className="eyebrow mt-5 !text-[10px]">{brandOf(p)?.name}</p>
                    <Link href={`/product/${p.slug}`} className="font-display mt-1 text-3xl hover:text-gold">{p.name}</Link>
                    <p className="mt-2 text-xs text-ivory/50">{p.families.map((f) => t.family[f]).join(" · ")} · {[...p.notes.top.slice(0, 1), ...p.notes.heart.slice(0, 1), ...p.notes.base.slice(0, 1)].join(", ")}</p>
                    <div className="mt-auto flex items-center justify-between pt-5">
                      <span className="text-sm tabular-nums">{t.product.from} {price(minPrice(p))}</span>
                      <button onClick={() => { add(p.id, p.variants[0].ml); toast(t.product.added); }} className="label text-gold hover:text-ivory">{t.product.addToBag}</button>
                    </div>
                  </motion.div>
                ))}
              </div>
              <div className="mt-14 flex justify-center gap-4">
                <button onClick={() => { setA({}); setStep(0); }} className="btn btn-ghost">{t.finder.restart}</button>
                <Link href="/collection" className="btn btn-gold">{t.hero.explore}</Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Options({ options, value, onPick }: { options: [string, string][]; value?: string; onPick(v: string): void }) {
  return (
    <div className={cn("grid gap-3", options.length > 4 ? "grid-cols-2 md:grid-cols-3" : options.length === 4 ? "grid-cols-2 md:grid-cols-4" : "grid-cols-1 md:grid-cols-3")} role="radiogroup">
      {options.map(([v, label], i) => (
        <motion.button
          key={v}
          role="radio"
          aria-checked={value === v}
          onClick={() => onPick(v)}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 + i * 0.06, duration: 0.6, ease }}
          className={cn("group relative overflow-hidden border px-6 py-7 text-left transition-colors duration-500", value === v ? "border-gold bg-gold/10" : "border-ivory/15 hover:border-ivory/40")}
          data-testid={`opt-${v}`}
        >
          <span className="font-display text-2xl md:text-3xl">{label}</span>
          <span className={cn("absolute top-4 right-4 h-2 w-2 rounded-full transition-all", value === v ? "bg-gold" : "bg-ivory/15")} />
        </motion.button>
      ))}
    </div>
  );
}
