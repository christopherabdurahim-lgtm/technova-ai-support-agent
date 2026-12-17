"use client";
import { useEffect } from "react";
import { useCart } from "@/stores/cart";

export function ClearCart() {
  useEffect(() => {
    const clear = () => useCart.getState().clear();
    if (useCart.persist.hasHydrated()) clear();
    else return useCart.persist.onFinishHydration(clear);
  }, []);
  return null;
}
