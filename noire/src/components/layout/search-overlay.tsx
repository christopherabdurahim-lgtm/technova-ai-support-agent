"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Loader2, Search, X } from "lucide-react";
import { useUI } from "@/stores/ui";
import { useMoney } from "@/components/providers/settings-provider";
import { useEscape, useLockScroll } from "@/hooks/use-lock-scroll";

type Hit = { id: string; slug: string; name: string; subtitle: string; price: number; image: string; category: string | null };
const SUGGESTIONS = ["Leather", "Silk", "Cashmere", "Boots", "Gown", "Gold"];

export function SearchOverlay() {
  const open = useUI((s) => s.searchOpen);
  const setOpen = useUI((s) => s.setSearchOpen);
  const router = useRouter();
  const money = useMoney();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const close = useCallback(() => setOpen(false), [setOpen]);
  useLockScroll(open);
  useEscape(close, open);

  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 250);
    else { setQ(""); setHits([]); }
  }, [open]);

  useEffect(() => {
    if (q.trim().length < 2) { setHits([]); setTotal(0); return; }
    const ctrl = new AbortController();
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const data = await res.json();
        setHits(data.items); setTotal(data.total);
      } catch { /* aborted */ } finally { setLoading(false); }
    }, 220);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    close();
    router.push(`/shop?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] overflow-y-auto bg-ink/90 backdrop-blur-2xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          role="dialog"
          aria-modal="true"
          aria-label="Search"
          data-lenis-prevent
        >
          <div className="container-x pt-6 md:pt-10">
            <div className="flex justify-end">
              <button onClick={close} aria-label="Close search" className="grid size-11 place-items-center rounded-full border border-line transition hover:rotate-90 hover:border-bone">
                <X className="size-4" />
              </button>
            </div>
            <motion.form
              onSubmit={submit}
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
              className="mx-auto mt-8 max-w-4xl md:mt-16"
              role="search"
            >
              <label htmlFor="site-search" className="eyebrow">Search the house</label>
              <div className="mt-4 flex items-center gap-4 border-b border-bone/30 pb-4 focus-within:border-primary">
                <Search className="size-6 shrink-0 text-smoke md:size-8" strokeWidth={1.2} />
                <input
                  ref={input}
                  id="site-search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Leather, silk, boots…"
                  autoComplete="off"
                  className="w-full bg-transparent font-display text-4xl outline-none placeholder:text-bone/20 md:text-7xl"
                />
                {loading && <Loader2 className="size-5 animate-spin text-smoke" />}
              </div>
              {q.trim().length < 2 && (
                <div className="mt-6 flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button type="button" key={s} onClick={() => setQ(s)} className="chip">{s}</button>
                  ))}
                </div>
              )}
            </motion.form>

            <div className="mx-auto mt-10 max-w-4xl pb-16">
              {q.trim().length >= 2 && !loading && hits.length === 0 && (
                <p className="text-smoke">No pieces match &ldquo;{q}&rdquo;. Try another word.</p>
              )}
              <ul className="grid gap-2">
                {hits.map((h, i) => (
                  <motion.li key={h.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                    <Link href={`/product/${h.slug}`} onClick={close} className="group flex items-center gap-5 rounded-2xl p-3 transition hover:bg-bone/5">
                      <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-lg bg-panel">
                        {h.image && <Image src={h.image} alt="" fill sizes="64px" className="object-cover" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-2xl group-hover:text-primary">{h.name}</p>
                        <p className="text-xs text-smoke">{h.category} · {h.subtitle}</p>
                      </div>
                      <span className="font-mono text-sm">{money(h.price)}</span>
                    </Link>
                  </motion.li>
                ))}
              </ul>
              {total > hits.length && (
                <button onClick={submit} className="btn btn-ghost mt-6">
                  View all {total} results <ArrowRight className="size-4" />
                </button>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
