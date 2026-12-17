"use client";
import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { updateStock } from "@/actions/admin/products";
import { cn } from "@/lib/utils";

export function StockInput({ id, stock, label }: { id: string; stock: number; label: string }) {
  const [value, setValue] = useState(String(stock));
  const [saved, setSaved] = useState(stock);
  const [state, setState] = useState<"idle" | "ok" | "error">("idle");
  const [pending, start] = useTransition();
  const dirty = Number(value) !== saved;
  const commit = () => {
    const n = Number(value);
    if (!dirty) return;
    start(async () => {
      const r = await updateStock(id, n);
      if (r.ok) { setSaved(n); setState("ok"); setTimeout(() => setState("idle"), 1500); }
      else { setState("error"); setValue(String(saved)); }
    });
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); commit(); }} className="inline-flex items-center justify-end gap-2">
      <input
        type="number" min={0} step={1} value={value} onChange={(e) => setValue(e.target.value)} onBlur={commit}
        aria-label={`Stock for ${label}`} data-testid="stock-input"
        className={cn("field !h-9 !w-20 !px-2 text-right font-mono !text-sm", state === "error" && "!border-red-400", saved === 0 && "text-red-300", saved > 0 && saved <= 3 && "text-accent")}
      />
      <span className="grid size-5 place-items-center" aria-live="polite">
        {pending ? <Loader2 className="size-4 animate-spin text-mist" /> : state === "ok" ? <Check className="size-4 text-emerald-300" aria-label="Saved" /> : null}
      </span>
    </form>
  );
}
