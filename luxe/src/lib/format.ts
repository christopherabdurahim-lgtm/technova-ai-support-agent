import type { Locale } from "./types";
import { dictionaries } from "@/i18n/dictionaries";

/** 2650000 → "2 650 000 so‘m" (narrow no-break spaces, Uzbek convention). */
export function formatUZS(amount: number, locale: Locale = "ru"): string {
  const n = Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
  return `${n}\u00a0${dictionaries[locale].common.sum}`;
}

/** Normalises any input to +998XXXXXXXXX or returns null. */
export function normalizeUzPhone(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.length === 9) d = "998" + d;
  if (d.length !== 12 || !d.startsWith("998")) return null;
  // Uzbek mobile/landline operator codes start with 2–9 (e.g. 33, 50, 55, 71, 77, 88, 90–99).
  if (!/^998[2-9]\d{8}$/.test(d)) return null;
  return "+" + d;
}

/** Progressive mask for an input field: "+998 90 123 45 67". */
export function maskUzPhone(input: string): string {
  let d = input.replace(/\D/g, "");
  if (!d.startsWith("998")) d = "998" + d.replace(/^998/, "");
  d = d.slice(0, 12);
  const p = [d.slice(0, 3), d.slice(3, 5), d.slice(5, 8), d.slice(8, 10), d.slice(10, 12)].filter(Boolean);
  return "+" + p.join(" ");
}

export function interpolate(s: string, vars: Record<string, string | number>) {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}
