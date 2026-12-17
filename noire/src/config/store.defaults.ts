import type { StoreSettings } from "@/db/schema";

/**
 * Brand defaults. These seed the `settings` table on first run; after that the
 * live values are edited from Admin → Settings and stored in the database.
 * To re-skin the platform for another business, change these (or the admin
 * settings) — no component needs to be touched.
 */
export const DEFAULT_SETTINGS: StoreSettings = {
  name: "NOIRÉ",
  tagline: "Wear your identity.",
  logoText: "NOIRÉ",
  logoImage: null,
  description:
    "NOIRÉ is a Paris-born house of after-dark luxury — tailoring, outerwear and accessories cut for the ones who own the night.",
  email: "concierge@noire.store",
  phone: "+33 1 84 88 20 26",
  address: "18 Rue de Turenne, 75004 Paris, France",
  currency: "EUR",
  locale: "en-IE",
  taxRate: 20,
  taxIncluded: true,
  shippingMethods: [
    { id: "standard", label: "Standard", description: "3–5 business days, tracked", price: 1500, freeOver: 30000 },
    { id: "express", label: "Express", description: "1–2 business days, signature on delivery", price: 3000, freeOver: null },
    { id: "atelier", label: "Atelier pickup", description: "Collect from our Paris atelier", price: 0, freeOver: null },
  ],
  shippingCountries: ["France", "Belgium", "Germany", "Italy", "Spain", "Netherlands", "United Kingdom", "Switzerland", "United States"],
  colors: { background: "#07060a", foreground: "#f3efe9", primary: "#9b5cff", accent: "#ff6a2b" },
  social: {
    instagram: "https://instagram.com/",
    tiktok: "https://tiktok.com/",
    pinterest: "https://pinterest.com/",
  },
  announcement: "Complimentary standard shipping on orders over €300 · 30-day returns",
  paymentMethods: { card: true, cod: true, bankTransfer: true },
  bankTransferInstructions:
    "Transfer the order total to IBAN FR76 0000 0000 0000 0000 0000 000 (BIC NOIRFRPP), quoting your order number. We ship once the transfer arrives.",
};
