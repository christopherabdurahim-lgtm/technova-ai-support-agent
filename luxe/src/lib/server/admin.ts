import "server-only";
import { db, newId, type Collections } from "./db";
import { adjustStock } from "./orders";
import type { Brand, Campaign, Category, Family, I18nText, Order, OrderStatus, PaymentStatus, Product, Role, StoreBranch } from "@/lib/types";

/** Minimum role per collection for read/write; deletes need `admin` except where noted. */
export const PERMS: Record<string, { read: Role; write: Role; del: Role }> = {
  products: { read: "manager", write: "manager", del: "admin" },
  brands: { read: "manager", write: "admin", del: "admin" },
  categories: { read: "manager", write: "admin", del: "admin" },
  orders: { read: "manager", write: "manager", del: "admin" },
  campaigns: { read: "manager", write: "admin", del: "admin" },
  inquiries: { read: "manager", write: "manager", del: "admin" },
  reviews: { read: "manager", write: "manager", del: "manager" },
  subscribers: { read: "manager", write: "admin", del: "admin" },
  stores: { read: "manager", write: "admin", del: "admin" },
};
export type AdminCollection = keyof typeof PERMS & keyof Collections;

const s = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const n = (v: unknown, min = 0, max = 1e12) => {
  const x = Number(v);
  return Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : min;
};
const i18n = (v: unknown, max = 1000): I18nText => {
  const o = (v ?? {}) as Record<string, unknown>;
  return { en: s(o.en, max), ru: s(o.ru, max), uz: s(o.uz, max) };
};
const slugify = (v: string) => v.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
const arr = (v: unknown, max = 30) => (Array.isArray(v) ? v.map((x) => s(x, 80)).filter(Boolean).slice(0, max) : []);
const hex = (v: unknown, d: string) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
const oneOf = <T extends string>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
const URL_RE = /^(\/[\w\-./]+|https:\/\/[\w\-.]+\/[\w\-./%?=&]+)$/;

type Result<T> = { ok: T } | { error: string };

export async function validate(col: AdminCollection, input: Record<string, any>, existing: any | null): Promise<Result<any>> {
  const now = new Date().toISOString();
  switch (col) {
    case "products": {
      const name = s(input.name, 120);
      const brandId = s(input.brandId, 60);
      if (!name || !(await db.get("brands", brandId))) return { error: "name_and_brand_required" };
      const variants = (Array.isArray(input.variants) ? input.variants : []).slice(0, 8).map((v: any, i: number) => ({ ml: n(v.ml, 1, 1000), price: Math.round(n(v.price, 0, 1e10)), stock: Math.round(n(v.stock, 0, 1e6)), sku: s(v.sku, 40) || `SKU-${i}` }));
      if (!variants.length) return { error: "variant_required" };
      const slug = slugify(s(input.slug) || `${brandId}-${name}`);
      const clash = (await db.list("products")).find((p) => p.slug === slug && p.id !== existing?.id);
      if (clash) return { error: "slug_taken" };
      const fam: Family[] = ["fresh", "woody", "floral", "spicy", "sweet", "oriental"];
      const p: Product = {
        id: existing?.id ?? slug,
        slug,
        brandId,
        name,
        concentration: oneOf(input.concentration, ["EDT", "EDP", "Parfum", "Extrait"] as const, "EDP"),
        gender: oneOf(input.gender, ["men", "women", "unisex"] as const, "unisex"),
        segment: oneOf(input.segment, ["designer", "niche", "arabic"] as const, "designer"),
        families: arr(input.families).filter((f): f is Family => fam.includes(f as Family)),
        collections: arr(input.collections),
        variants,
        notes: { top: arr(input.notes?.top), heart: arr(input.notes?.heart), base: arr(input.notes?.base) },
        longevity: Math.round(n(input.longevity, 1, 5)),
        sillage: Math.round(n(input.sillage, 1, 5)),
        occasions: arr(input.occasions).filter((o) => ["day", "evening", "office", "special"].includes(o)) as Product["occasions"],
        description: i18n(input.description, 2000),
        images: arr(input.images, 10).filter((u) => URL_RE.test(u)),
        bottle: {
          shape: oneOf(input.bottle?.shape, ["tall", "square", "round", "flask", "pillar", "octagon"] as const, "tall"),
          glass: hex(input.bottle?.glass, "#e9dcc4"),
          liquid: hex(input.bottle?.liquid, "#c99a4a"),
          cap: oneOf(input.bottle?.cap, ["cube", "cylinder", "sphere", "facet", "tall"] as const, "facet"),
          capColor: hex(input.bottle?.capColor, "#c8a86b"),
          capMetal: input.bottle?.capMetal !== false,
        },
        active: input.active !== false,
        demoPrice: Boolean(input.demoPrice),
        createdAt: existing?.createdAt ?? now,
      };
      if (!p.families.length) p.families = ["woody"];
      if (!p.images.length) p.images = existing?.images ?? [];
      return { ok: p };
    }
    case "brands": {
      const name = s(input.name, 80);
      if (!name) return { error: "name_required" };
      const slug = slugify(s(input.slug) || name);
      const b: Brand = { id: existing?.id ?? slug, slug, name, country: s(input.country, 60), description: i18n(input.description), active: input.active !== false };
      return { ok: b };
    }
    case "categories": {
      const slug = slugify(s(input.slug) || s(input.name?.en));
      if (!slug) return { error: "slug_required" };
      const c: Category = { id: existing?.id ?? slug, slug, kind: oneOf(input.kind, ["gender", "segment", "collection"] as const, "collection"), name: i18n(input.name, 80), sort: Math.round(n(input.sort, 0, 999)) };
      return { ok: c };
    }
    case "campaigns": {
      const code = s(input.code, 30).toUpperCase().replace(/[^A-Z0-9_-]/g, "");
      if (!code) return { error: "code_required" };
      const dup = (await db.list("campaigns")).find((c) => c.code === code && c.id !== existing?.id);
      if (dup) return { error: "code_taken" };
      const type = oneOf(input.type, ["percent", "fixed"] as const, "percent");
      const c: Campaign = { id: existing?.id ?? newId("c_"), code, title: i18n(input.title, 200), type, value: type === "percent" ? n(input.value, 0, 90) : Math.round(n(input.value, 0, 1e9)), minSubtotal: Math.round(n(input.minSubtotal)), active: Boolean(input.active), startsAt: s(input.startsAt, 40) || null, endsAt: s(input.endsAt, 40) || null };
      return { ok: c };
    }
    case "stores": {
      const name = s(input.name, 120);
      if (!name) return { error: "name_required" };
      const st: StoreBranch = { id: existing?.id ?? newId("s_"), name, address: i18n(input.address, 300), city: s(input.city, 80), phone: s(input.phone, 40), hours: s(input.hours, 80), lat: n(input.lat, -90, 90), lng: n(input.lng, -180, 180), services: arr(input.services), isDemo: Boolean(input.isDemo) };
      return { ok: st };
    }
    case "inquiries": {
      if (!existing) return { error: "not_found" };
      return { ok: { ...existing, status: oneOf(input.status, ["new", "handled"] as const, existing.status) } };
    }
    case "reviews": {
      if (!existing) return { error: "not_found" };
      return { ok: { ...existing, approved: Boolean(input.approved) } };
    }
    case "orders": {
      if (!existing) return { error: "not_found" };
      const o = structuredClone(existing) as Order;
      const status = oneOf(input.status, ["new", "confirmed", "processing", "shipped", "delivered", "cancelled"] as const, o.status) as OrderStatus;
      if (status !== o.status) {
        if (o.status === "cancelled") return { error: "order_cancelled" };
        if (status === "cancelled") for (const it of o.items) if (it.kind === "product") await adjustStock(it.productId, it.ml, it.qty);
        o.history.push({ at: now, status, note: s(input.note, 200) || undefined });
        o.status = status;
      }
      if (input.paymentStatus && input.paymentStatus !== o.paymentStatus) {
        // Only offline payments (cash / card on delivery) can be confirmed manually.
        // Online payment status is owned by verified provider callbacks.
        if (!["cash", "card_on_delivery"].includes(o.paymentMethod)) return { error: "online_payment_status_is_provider_controlled" };
        o.paymentStatus = oneOf(input.paymentStatus, ["unpaid", "paid", "refunded"] as const, o.paymentStatus) as PaymentStatus;
      }
      o.updatedAt = now;
      return { ok: o };
    }
    case "subscribers":
      return { error: "read_only" };
  }
  return { error: "unknown_collection" };
}
