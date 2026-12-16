"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface CartLine {
  key: string;
  kind: "product" | "giftcard";
  productId: string;
  ml: number;
  qty: number;
  amount?: number;
  recipient?: string;
  message?: string;
}

interface ShopState {
  cart: CartLine[];
  wishlist: string[];
  compare: string[];
  recent: string[];
  cartOpen: boolean;
  searchOpen: boolean;
  addToCart(productId: string, ml: number, qty?: number): void;
  addGiftCard(amount: number, recipient: string, message: string): void;
  setQty(key: string, qty: number): void;
  removeLine(key: string): void;
  clearCart(): void;
  toggleWishlist(id: string): void;
  toggleCompare(id: string): void;
  clearCompare(): void;
  pushRecent(id: string): void;
  setCartOpen(v: boolean): void;
  setSearchOpen(v: boolean): void;
}

const clamp = (n: number) => Math.max(1, Math.min(10, Math.floor(n)));

export const useShop = create<ShopState>()(
  persist(
    (set, get) => ({
      cart: [],
      wishlist: [],
      compare: [],
      recent: [],
      cartOpen: false,
      searchOpen: false,
      addToCart(productId, ml, qty = 1) {
        const key = `${productId}:${ml}`;
        const cart = [...get().cart];
        const line = cart.find((l) => l.key === key);
        if (line) line.qty = clamp(line.qty + qty);
        else cart.push({ key, kind: "product", productId, ml, qty: clamp(qty) });
        set({ cart, cartOpen: true });
      },
      addGiftCard(amount, recipient, message) {
        set({ cart: [...get().cart, { key: `gift:${Date.now()}`, kind: "giftcard", productId: "giftcard", ml: 0, qty: 1, amount, recipient, message }], cartOpen: true });
      },
      setQty(key, qty) {
        set({ cart: get().cart.map((l) => (l.key === key ? { ...l, qty: clamp(qty) } : l)) });
      },
      removeLine(key) {
        set({ cart: get().cart.filter((l) => l.key !== key) });
      },
      clearCart() {
        set({ cart: [] });
      },
      toggleWishlist(id) {
        const w = get().wishlist;
        set({ wishlist: w.includes(id) ? w.filter((x) => x !== id) : [id, ...w] });
      },
      toggleCompare(id) {
        const c = get().compare;
        set({ compare: c.includes(id) ? c.filter((x) => x !== id) : [...c, id].slice(-4) });
      },
      clearCompare() {
        set({ compare: [] });
      },
      pushRecent(id) {
        set({ recent: [id, ...get().recent.filter((x) => x !== id)].slice(0, 12) });
      },
      setCartOpen(v) {
        set({ cartOpen: v });
      },
      setSearchOpen(v) {
        set({ searchOpen: v });
      },
    }),
    {
      name: "luxe-shop",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ cart: s.cart, wishlist: s.wishlist, compare: s.compare, recent: s.recent }),
    },
  ),
);

/** True after the persisted state has been read from localStorage (avoids hydration mismatches). */
import { useEffect, useState } from "react";
export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => setH(true), []);
  return h;
}
