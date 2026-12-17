"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function Accordion({ items, defaultOpen = 0 }: { items: { title: string; content: React.ReactNode }[]; defaultOpen?: number | null }) {
  const [open, setOpen] = useState<number | null>(defaultOpen);
  return (
    <div className="border-t border-line">
      {items.map((it, i) => (
        <div key={it.title} className="border-b border-line">
          <h3>
            <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center justify-between py-5 text-left">
              <span className="text-sm font-medium uppercase tracking-[0.14em]">{it.title}</span>
              <span className={cn("relative size-3 transition duration-500", open === i && "rotate-45")} aria-hidden>
                <span className="absolute inset-x-0 top-1/2 h-px bg-bone" /><span className="absolute inset-y-0 left-1/2 w-px bg-bone" />
              </span>
            </button>
          </h3>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
                <div className="pb-6 text-sm leading-relaxed text-smoke">{it.content}</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}
