"use client";
import { useEffect } from "react";
import { syncWishlist } from "@/actions/engagement";
import { useWishlist } from "@/stores/wishlist";

/** Merges the local wishlist into the account once the visitor is signed in. */
export function WishlistSync({ signedIn }: { signedIn: boolean }) {
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    const run = async () => {
      // wait for localStorage rehydration
      await Promise.resolve(useWishlist.persist.hasHydrated() || new Promise((r) => useWishlist.persist.onFinishHydration(() => r(null))));
      const res = await syncWishlist(useWishlist.getState().ids);
      if (!cancelled && res.signedIn) useWishlist.getState().set(res.ids);
    };
    void run();
    return () => { cancelled = true; };
  }, [signedIn]);
  return null;
}
