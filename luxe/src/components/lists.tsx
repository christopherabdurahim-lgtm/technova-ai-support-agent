"use client";
import Link from "next/link";
import Image from "next/image";
import { useCatalog, useI18n, useToast } from "./providers";
import { useHydrated, useShop } from "@/store/shop";
import { ProductCard } from "./product-card";
import { SplitText } from "./motion";
import { IconClose } from "./icons";
import type { Product } from "@/lib/types";

export function WishlistView() {
  const { t } = useI18n();
  const { byId } = useCatalog();
  const hydrated = useHydrated();
  const ids = useShop((s) => s.wishlist);
  const list = (hydrated ? ids.map(byId).filter(Boolean) : []) as Product[];
  return (
    <div className="mx-auto max-w-[1600px] px-6 pt-36 pb-28 md:px-10 md:pt-44">
      <SplitText as="h1" text={t.wishlist.title} immediate className="font-display mb-14 text-[clamp(3rem,8vw,7rem)] leading-none" />
      {hydrated && list.length === 0 ? (
        <div className="py-16"><p className="font-display text-3xl text-ivory/55">{t.wishlist.empty}</p><Link href="/collection" className="btn btn-gold mt-10">{t.hero.explore}</Link></div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-12 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">{list.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}</div>
      )}
    </div>
  );
}

export function CompareView() {
  const { t, price } = useI18n();
  const { byId, brandOf } = useCatalog();
  const toast = useToast();
  const hydrated = useHydrated();
  const ids = useShop((s) => s.compare);
  const toggle = useShop((s) => s.toggleCompare);
  const clear = useShop((s) => s.clearCompare);
  const add = useShop((s) => s.addToCart);
  const list = (hydrated ? ids.map(byId).filter(Boolean) : []) as Product[];
  const rows: [string, (p: Product) => React.ReactNode][] = [
    [t.shop.brand, (p) => brandOf(p)?.name],
    [t.product.concentration, (p) => p.concentration],
    [t.product.gender, (p) => t.gender[p.gender]],
    [t.product.family, (p) => p.families.map((f) => t.family[f]).join(", ")],
    [t.product.top, (p) => p.notes.top.join(", ")],
    [t.product.heart, (p) => p.notes.heart.join(", ")],
    [t.product.base, (p) => p.notes.base.join(", ")],
    [t.product.longevity, (p) => "●".repeat(p.longevity) + "○".repeat(5 - p.longevity)],
    [t.product.sillage, (p) => "●".repeat(p.sillage) + "○".repeat(5 - p.sillage)],
    [t.product.occasions, (p) => p.occasions.map((o) => t.occasion[o]).join(", ")],
    [t.product.volume, (p) => p.variants.map((v) => `${v.ml} ${t.common.ml} — ${price(v.price)}`).join("\n")],
  ];
  return (
    <div className="mx-auto max-w-[1600px] px-6 pt-36 pb-28 md:px-10 md:pt-44">
      <div className="mb-14 flex items-end justify-between gap-6">
        <SplitText as="h1" text={t.compare.title} immediate className="font-display text-[clamp(2.6rem,7vw,6rem)] leading-none" />
        {list.length > 0 && <button onClick={clear} className="label text-ivory/50 hover:text-gold">{t.compare.clear}</button>}
      </div>
      {hydrated && list.length === 0 ? (
        <div className="py-10"><p className="font-display text-3xl text-ivory/55">{t.compare.empty}</p><Link href="/collection" className="btn btn-gold mt-10">{t.hero.explore}</Link></div>
      ) : (
        <div className="overflow-x-auto" data-lenis-prevent>
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr>
                <th className="w-44" />
                {list.map((p) => (
                  <th key={p.id} className="px-4 pb-8 align-bottom font-normal">
                    <div className="relative">
                      <button onClick={() => toggle(p.id)} className="absolute top-0 right-0 z-10 text-ivory/40 hover:text-gold" aria-label={t.cart.remove}><IconClose width={16} /></button>
                      <Link href={`/product/${p.slug}`} className="product-stage relative mb-4 block aspect-[4/5]" style={{ ["--tint" as string]: p.bottle.liquid }}><Image src={p.images[0]} alt={p.name} fill sizes="25vw" className="object-contain p-3" /></Link>
                      <p className="font-display text-2xl">{p.name}</p>
                      <button onClick={() => { add(p.id, p.variants[0].ml); toast(t.product.added); }} className="label mt-3 text-gold hover:text-ivory">{t.product.addToBag}</button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, fn]) => (
                <tr key={label} className="border-t border-ivory/10">
                  <th scope="row" className="label py-5 pr-4 align-top font-normal text-ivory/50">{label}</th>
                  {list.map((p) => <td key={p.id} className="px-4 py-5 align-top text-sm whitespace-pre-line text-ivory/80">{fn(p)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
