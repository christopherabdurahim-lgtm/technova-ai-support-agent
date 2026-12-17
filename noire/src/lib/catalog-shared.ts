import type { ColorOption } from "@/db/schema";

export type ProductCard = {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  price: number;
  compareAtPrice: number | null;
  images: string[];
  colors: ColorOption[];
  sizes: string[];
  isNew: boolean;
  featured: boolean;
  categorySlug: string | null;
  categoryName: string | null;
  stock: number;
  rating: number;
  reviewCount: number;
};

export const SORTS = {
  featured: "Featured",
  newest: "Newest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  rating: "Top rated",
} as const;
export type SortKey = keyof typeof SORTS;

export type ProductFilters = {
  q?: string;
  category?: string;
  collection?: string;
  colors?: string[];
  sizes?: string[];
  min?: number; // minor units
  max?: number;
  inStock?: boolean;
  onSale?: boolean;
  sort?: SortKey;
  page?: number;
  perPage?: number;
};

// Correlated subqueries use explicit aliases so they stay valid in single- and multi-table selects.
