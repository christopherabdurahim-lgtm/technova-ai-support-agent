"use client";
import { useEffect } from "react";
import { useCart } from "@/stores/cart";
import { useWishlist } from "@/stores/wishlist";

/** Loads the persisted bag & wishlist from localStorage once the app has hydrated. */
export function StoreHydration() {
  useEffect(() => {
    void Promise.resolve(useCart.persist.rehydrate()).finally(() => useCart.setState({ hydrated: true }));
    void useWishlist.persist.rehydrate();
    // Keep tabs in sync: a change in another tab re-reads storage here.
    const onStorage = (e: StorageEvent) => {
      if (e.key === "noire-cart-v1") void useCart.persist.rehydrate();
      if (e.key === "noire-wishlist-v1") void useWishlist.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  return null;
}
