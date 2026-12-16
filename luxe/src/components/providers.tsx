"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { dictionaries, type Dict } from "@/i18n/dictionaries";
import { formatUZS, interpolate } from "@/lib/format";
import type { Brand, Category, I18nText, Locale, Product, SessionUser } from "@/lib/types";

// ───────────────────────────── i18n ─────────────────────────────
interface I18n {
  locale: Locale;
  t: Dict;
  setLocale(l: Locale): void;
  tx(text: I18nText): string;
  price(n: number): string;
  fmt(s: string, vars: Record<string, string | number>): string;
}
const I18nCtx = createContext<I18n>(null!);
export const useI18n = () => useContext(I18nCtx);

// ───────────────────────────── Catalog ─────────────────────────────
interface Catalog {
  products: Product[];
  brands: Brand[];
  categories: Category[];
  brandOf(p: Product): Brand | undefined;
  byId(id: string): Product | undefined;
}
const CatalogCtx = createContext<Catalog>(null!);
export const useCatalog = () => useContext(CatalogCtx);

// ───────────────────────────── Session / toast ─────────────────────────────
const SessionCtx = createContext<SessionUser | null>(null);
export const useSession = () => useContext(SessionCtx);

type Toast = { id: number; text: string };
const ToastCtx = createContext<(text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function Providers(props: { locale: Locale; products: Product[]; brands: Brand[]; categories: Category[]; session: SessionUser | null; children: ReactNode }) {
  const router = useRouter();
  const [locale, setLocaleState] = useState(props.locale);
  useEffect(() => setLocaleState(props.locale), [props.locale]);

  const setLocale = useCallback(
    (l: Locale) => {
      document.cookie = `luxe_locale=${l}; path=/; max-age=31536000; samesite=lax`;
      document.documentElement.lang = l;
      setLocaleState(l);
      router.refresh();
    },
    [router],
  );

  const i18n = useMemo<I18n>(
    () => ({
      locale,
      t: dictionaries[locale],
      setLocale,
      tx: (text) => text?.[locale] || text?.en || "",
      price: (n) => formatUZS(n, locale),
      fmt: interpolate,
    }),
    [locale, setLocale],
  );

  const catalog = useMemo<Catalog>(() => {
    const bm = new Map(props.brands.map((b) => [b.id, b]));
    const pm = new Map(props.products.map((p) => [p.id, p]));
    return { products: props.products, brands: props.brands, categories: props.categories, brandOf: (p) => bm.get(p.brandId), byId: (id) => pm.get(id) };
  }, [props.products, props.brands, props.categories]);

  const [toasts, setToasts] = useState<Toast[]>([]);
  const toast = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }, []);

  return (
    <I18nCtx.Provider value={i18n}>
      <CatalogCtx.Provider value={catalog}>
        <SessionCtx.Provider value={props.session}>
          <ToastCtx.Provider value={toast}>
            {props.children}
            <div aria-live="polite" className="pointer-events-none fixed bottom-6 left-1/2 z-[90] flex -translate-x-1/2 flex-col items-center gap-2">
              {toasts.map((t) => (
                <div key={t.id} className="toast-in rounded-full border border-gold/30 bg-ink/90 px-5 py-2.5 text-[12px] tracking-[0.14em] text-ivory uppercase shadow-2xl backdrop-blur-md">
                  {t.text}
                </div>
              ))}
            </div>
          </ToastCtx.Provider>
        </SessionCtx.Provider>
      </CatalogCtx.Provider>
    </I18nCtx.Provider>
  );
}

export function minPrice(p: Product) {
  return Math.min(...p.variants.map((v) => v.price));
}
