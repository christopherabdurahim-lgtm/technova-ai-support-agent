"use client";
import { useCallback, useState } from "react";
import { checkCart } from "@/actions/cart";
import { useCart, type CartLine } from "@/stores/cart";

/** Re-prices the persisted cart against the database and drops unavailable lines. */
export function useCartSync() {
  const [notice, setNotice] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const sync = useCallback(async () => {
    const lines = useCart.getState().lines;
    if (!lines.length) return;
    setSyncing(true);
    try {
      const live = await checkCart(lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })));
      const map = new Map(live.map((l) => [l.variantId, l]));
      const messages: string[] = [];
      const next: CartLine[] = [];
      for (const l of useCart.getState().lines) {
        const v = map.get(l.variantId);
        if (!v || !v.available) {
          messages.push(`${l.name} (${l.size}) is no longer available and was removed.`);
          continue;
        }
        const quantity = Math.min(l.quantity, v.stock, 10);
        if (quantity < l.quantity) messages.push(`Only ${v.stock} left of ${l.name} (${l.size}) — quantity updated.`);
        if (v.price !== l.price) messages.push(`The price of ${l.name} has been updated.`);
        next.push({ ...l, name: v.name, slug: v.slug, image: v.image || l.image, price: v.price, maxQuantity: v.stock, quantity });
      }
      useCart.getState().replace(next);
      setNotice(messages.length ? messages.join(" ") : null);
    } finally {
      setSyncing(false);
    }
  }, []);
  return { sync, notice, syncing };
}
