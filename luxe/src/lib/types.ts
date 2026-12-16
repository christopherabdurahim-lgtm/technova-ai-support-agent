export type Locale = "en" | "ru" | "uz";
export type I18nText = Record<Locale, string>;

export type Gender = "men" | "women" | "unisex";
export type Segment = "designer" | "niche" | "arabic";
export type Family = "fresh" | "woody" | "floral" | "spicy" | "sweet" | "oriental";
export type Occasion = "day" | "evening" | "office" | "special";
export type Concentration = "EDT" | "EDP" | "Parfum" | "Extrait";

/** Parameters for the procedural 3D bottle used for renders and the viewer. */
export interface BottleStyle {
  shape: "tall" | "square" | "round" | "flask" | "pillar" | "octagon";
  glass: string; // glass tint (hex)
  liquid: string; // juice colour (hex)
  cap: "cube" | "cylinder" | "sphere" | "facet" | "tall";
  capColor: string; // hex
  capMetal: boolean;
}

export interface Variant {
  ml: number;
  price: number; // UZS, integer
  stock: number;
  sku: string;
}

export interface Product {
  id: string;
  slug: string;
  brandId: string;
  name: string;
  concentration: Concentration;
  gender: Gender;
  segment: Segment;
  families: Family[];
  /** Category slugs this product belongs to (collections such as "new", "bestseller", "exclusive", "gift"). */
  collections: string[];
  variants: Variant[];
  notes: { top: string[]; heart: string[]; base: string[] };
  /** Editorial guide 1–5. */
  longevity: number;
  sillage: number;
  occasions: Occasion[];
  description: I18nText;
  images: string[];
  bottle: BottleStyle;
  active: boolean;
  /** True while the price is placeholder data that must be replaced by the retailer. */
  demoPrice: boolean;
  createdAt: string;
}

export interface Brand {
  id: string;
  slug: string;
  name: string;
  country: string;
  description: I18nText;
  active: boolean;
}

export interface Category {
  id: string;
  slug: string;
  kind: "gender" | "segment" | "collection";
  name: I18nText;
  sort: number;
}

export type OrderStatus = "new" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled";
export type PaymentMethod = "cash" | "card_on_delivery" | "click" | "payme" | "uzum";
export type PaymentStatus = "unpaid" | "pending" | "paid" | "failed" | "refunded";

export interface OrderItem {
  kind: "product" | "giftcard";
  productId: string;
  slug: string;
  name: string;
  brand: string;
  ml: number;
  unitPrice: number;
  qty: number;
  meta?: { recipient?: string; message?: string };
}

export interface Order {
  id: string;
  number: string;
  createdAt: string;
  updatedAt: string;
  userId: string | null;
  customer: { name: string; phone: string; email: string };
  address: { region: string; city: string; street: string; notes: string };
  delivery: "courier" | "pickup";
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  promoCode: string | null;
  locale: Locale;
  history: { at: string; status: OrderStatus; note?: string }[];
  /** Provider transaction data written only by verified server-side callbacks. */
  payment?: { provider: string; transactionId: string; state: number; createTime?: number; performTime?: number; cancelTime?: number; reason?: number | null };
}

export interface Campaign {
  id: string;
  code: string;
  title: I18nText;
  type: "percent" | "fixed";
  value: number;
  minSubtotal: number;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
}

export interface Inquiry {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  email: string;
  topic: string;
  message: string;
  status: "new" | "handled";
}

export interface Review {
  id: string;
  productId: string;
  createdAt: string;
  name: string;
  rating: number;
  text: string;
  approved: boolean;
  userId: string | null;
}

export interface Subscriber {
  email: string;
  createdAt: string;
}

export interface StoreBranch {
  id: string;
  name: string;
  address: I18nText;
  city: string;
  phone: string;
  hours: string;
  lat: number;
  lng: number;
  services: string[];
  /** True until the retailer replaces it with verified branch data. */
  isDemo: boolean;
}

export type Role = "customer" | "manager" | "admin";

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: Role;
  passwordHash: string;
  createdAt: string;
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}
