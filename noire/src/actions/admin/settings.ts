"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { assertAdmin } from "@/lib/auth";
import { STORE_SETTINGS_KEY } from "@/lib/settings";
import { CURRENCIES } from "@/config/currencies";
import { isAllowedImageUrl } from "@/config/image-hosts";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Colours must be #RRGGBB");
const url = z.string().trim().max(300).refine((s) => !s || /^https:\/\//.test(s), "Links must start with https://");
const minor = z.coerce.number().min(0).max(1_000_000).transform((n) => Math.round(n * 100));

const schema = z.object({
  name: z.string().trim().min(1, "Store name is required").max(60),
  tagline: z.string().trim().max(120),
  logoText: z.string().trim().min(1, "Logo text is required").max(40),
  logoImage: z.string().trim().max(1000).refine((s) => !s || isAllowedImageUrl(s), "Logo must be an uploaded file or an allowed https image host").nullable().transform((s) => s || null),
  description: z.string().trim().max(600),
  email: z.string().trim().email("Enter a valid contact email"),
  phone: z.string().trim().max(40),
  address: z.string().trim().max(200),
  currency: z.enum(CURRENCIES.map((c) => c.code) as [string, ...string[]]),
  locale: z.string().trim().refine((l) => { try { return Intl.NumberFormat.supportedLocalesOf([l]).length > 0; } catch { return false; } }, "Unknown locale (try en-GB, fr-FR, en-US)"),
  taxRate: z.coerce.number().min(0).max(50),
  taxIncluded: z.boolean(),
  shippingMethods: z.array(z.object({
    id: z.string().trim().min(1).max(30).regex(/^[a-z0-9-]+$/, "Shipping ids use lowercase letters, numbers and dashes"),
    label: z.string().trim().min(1, "Shipping label is required").max(40),
    description: z.string().trim().max(120),
    price: minor,
    freeOver: minor.nullable(),
  })).min(1, "Add at least one shipping method").max(8),
  shippingCountries: z.array(z.string().trim().min(2).max(60)).min(1, "Add at least one shipping country").max(250),
  colors: z.object({ background: hex, foreground: hex, primary: hex, accent: hex }),
  social: z.object({ instagram: url, tiktok: url, pinterest: url }),
  announcement: z.string().trim().max(160),
  paymentMethods: z.object({ card: z.boolean(), cod: z.boolean(), bankTransfer: z.boolean() }).refine((p) => p.card || p.cod || p.bankTransfer, "Enable at least one payment method"),
  bankTransferInstructions: z.string().trim().max(800),
});

export type SettingsInput = z.input<typeof schema>;

export async function saveSettings(raw: SettingsInput) {
  await assertAdmin();
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false as const, message: parsed.error.issues[0].message };
  const value = parsed.data;
  if (new Set(value.shippingMethods.map((m) => m.id)).size !== value.shippingMethods.length) return { ok: false as const, message: "Shipping method ids must be unique." };
  await db.insert(settings).values({ key: STORE_SETTINGS_KEY, value }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
  revalidatePath("/", "layout");
  return { ok: true as const, message: "Settings saved. The storefront is updated." };
}
