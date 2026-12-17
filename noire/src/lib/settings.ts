import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settings, type StoreSettings } from "@/db/schema";
import { DEFAULT_SETTINGS } from "@/config/store.defaults";

export const STORE_SETTINGS_KEY = "store";

/** Store settings for this request: database values merged over the defaults. */
export const getSettings = cache(async (): Promise<StoreSettings> => {
  try {
    const row = await db.query.settings.findFirst({ where: eq(settings.key, STORE_SETTINGS_KEY) });
    const stored = (row?.value ?? {}) as Partial<StoreSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...stored,
      colors: { ...DEFAULT_SETTINGS.colors, ...(stored.colors ?? {}) },
      social: { ...DEFAULT_SETTINGS.social, ...(stored.social ?? {}) },
      paymentMethods: { ...DEFAULT_SETTINGS.paymentMethods, ...(stored.paymentMethods ?? {}) },
    };
  } catch (e) {
    console.error("[settings] falling back to defaults:", e);
    return DEFAULT_SETTINGS;
  }
});

export type PublicSettings = Pick<
  StoreSettings,
  | "name" | "tagline" | "logoText" | "logoImage" | "email" | "phone" | "address" | "currency" | "locale"
  | "taxRate" | "taxIncluded" | "shippingMethods" | "shippingCountries" | "social" | "announcement" | "paymentMethods"
> & { cardPaymentsAvailable: boolean };

export function toPublicSettings(s: StoreSettings): PublicSettings {
  return {
    name: s.name, tagline: s.tagline, logoText: s.logoText, logoImage: s.logoImage, email: s.email, phone: s.phone,
    address: s.address, currency: s.currency, locale: s.locale, taxRate: s.taxRate, taxIncluded: s.taxIncluded,
    shippingMethods: s.shippingMethods, shippingCountries: s.shippingCountries, social: s.social,
    announcement: s.announcement, paymentMethods: s.paymentMethods,
    cardPaymentsAvailable: s.paymentMethods.card && Boolean(process.env.STRIPE_SECRET_KEY),
  };
}
