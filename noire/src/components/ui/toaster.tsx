"use client";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { useUI } from "@/stores/ui";
import { cn } from "@/lib/utils";

export function Toaster() {
  const toasts = useUI((s) => s.toasts);
  const dismiss = useUI((s) => s.dismiss);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[90] flex flex-col items-center gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:items-end" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className={cn("glass-strong pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl p-3 pr-4 shadow-2xl", t.tone === "error" && "!border-red-400/40")}
            role="status"
          >
            {t.image ? (
              <div className="relative aspect-[4/5] w-11 shrink-0 overflow-hidden rounded-lg"><Image src={t.image} alt="" fill sizes="44px" className="object-cover" /></div>
            ) : (
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", t.tone === "error" ? "bg-red-500/20 text-red-300" : "bg-primary/20 text-primary")}>
                {t.tone === "error" ? <X className="size-4" /> : <Check className="size-4" />}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{t.title}</p>
              {t.description && <p className="truncate text-xs text-smoke">{t.description}</p>}
            </div>
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="text-smoke hover:text-bone"><X className="size-4" /></button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
