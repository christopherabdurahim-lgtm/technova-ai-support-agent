"use client";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type WishlistState = {
  ids: string[];
  toggle: (id: string) => boolean; // returns new "saved" state
  set: (ids: string[]) => void;
  has: (id: string) => boolean;
};

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      ids: [],
      toggle: (id) => {
        const saved = !get().ids.includes(id);
        set({ ids: saved ? [id, ...get().ids] : get().ids.filter((x) => x !== id) });
        return saved;
      },
      set: (ids) => set({ ids }),
      has: (id) => get().ids.includes(id),
    }),
    { name: "noire-wishlist-v1", storage: createJSONStorage(() => localStorage), skipHydration: true },
  ),
);
