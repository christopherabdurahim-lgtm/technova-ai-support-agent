"use client";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export function QuantityStepper({ value, max, onChange, size = "md", label = "Quantity" }: {
  value: number; max: number; onChange: (n: number) => void; size?: "sm" | "md"; label?: string;
}) {
  const h = size === "sm" ? "h-9" : "h-12";
  return (
    <div className={cn("inline-flex items-center rounded-full border border-line", h)} role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} aria-label="Decrease quantity" className={cn("grid aspect-square place-items-center rounded-full transition hover:bg-bone/5", h)}>
        <Minus className="size-3.5" />
      </button>
      <span className="min-w-6 text-center font-mono text-sm tabular-nums" aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity" className={cn("grid aspect-square place-items-center rounded-full transition hover:bg-bone/5 disabled:opacity-30", h)}>
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}
