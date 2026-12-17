"use client";
import { createContext, useContext } from "react";
import type { PublicSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/money";

const SettingsContext = createContext<PublicSettings | null>(null);

export function SettingsProvider({ value, children }: { value: PublicSettings; children: React.ReactNode }) {
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside <SettingsProvider>");
  return ctx;
}

export function useMoney() {
  const { currency, locale } = useSettings();
  return (minor: number) => formatMoney(minor, currency, locale);
}
