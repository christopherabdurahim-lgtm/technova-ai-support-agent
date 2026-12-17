import type { Metadata } from "next";
import { CartView } from "@/components/checkout/cart-view";
import { getFeaturedProducts } from "@/lib/catalog";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default async function CartPage() {
  const suggestions = await getFeaturedProducts(4);
  return <CartView suggestions={suggestions} />;
}
