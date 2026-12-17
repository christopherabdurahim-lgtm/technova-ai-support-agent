"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import type { ProductCard as Card } from "@/lib/catalog-shared";
import { useWishlist } from "@/stores/wishlist";
import { ProductCard } from "@/components/product/product-card";

export function WishlistView() {
  const ids = useWishlist((s) => s.ids);
  const [items, setItems] = useState<Card[] | null>(null);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    if (useWishlist.persist.hasHydrated()) setHydrated(true);
    return useWishlist.persist.onFinishHydration(() => setHydrated(true));
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    if (!ids.length) { setItems([]); return; }
    const ctrl = new AbortController();
    fetch(`/api/products?ids=${ids.join(",")}`, { signal: ctrl.signal }).then((r) => r.json()).then((d) => {
      const order = new Map(ids.map((id, i) => [id, i]));
      setItems((d.items as Card[]).sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)));
    }).catch(() => {});
    return () => ctrl.abort();
  }, [ids, hydrated]);

  return (
    <div className="container-x pt-32 md:pt-40">
      <div className="flex items-end justify-between border-b border-line pb-8">
        <h1 className="display text-6xl md:text-8xl">Wishlist</h1>
        <span className="font-mono text-xs text-smoke">{ids.length} saved</span>
      </div>
      {items === null ? (
        <div className="grid grid-cols-2 gap-6 py-10 md:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton aspect-[4/5] rounded-2xl" />)}</div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center py-28 text-center">
          <div className="grid size-24 place-items-center rounded-full border border-line"><Heart className="size-8 text-smoke" strokeWidth={1.2} /></div>
          <p className="mt-8 font-display text-4xl">Nothing saved yet</p>
          <p className="mt-2 text-smoke">Tap the heart on any piece to keep it here.</p>
          <Link href="/shop" className="btn btn-primary mt-8">Discover the collection</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-10 py-10 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
          {items.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
