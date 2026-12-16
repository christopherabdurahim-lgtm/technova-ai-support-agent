import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import * as seed from "@/lib/seed";
import type { Brand, Campaign, Category, Inquiry, Order, Product, Review, StoreBranch, Subscriber, UserRecord } from "@/lib/types";

/**
 * Data access layer.
 *
 * Every entity lives in a "collection" keyed by `id`. Two drivers implement it:
 *  - Supabase (PostgreSQL): one table per collection — `id text primary key, data jsonb`
 *    plus generated, indexed columns for querying and RLS (see supabase/schema.sql).
 *  - File: JSON files in ./.data for local development and demos without a database.
 * The driver is chosen automatically from environment variables.
 */

export interface Collections {
  products: Product;
  brands: Brand;
  categories: Category;
  orders: Order;
  campaigns: Campaign;
  inquiries: Inquiry;
  reviews: Review;
  subscribers: Subscriber & { id: string };
  stores: StoreBranch;
  users: UserRecord; // file mode only; Supabase mode uses Supabase Auth + profiles
}
type Name = keyof Collections;

interface Driver {
  list<N extends Name>(name: N): Promise<Collections[N][]>;
  get<N extends Name>(name: N, id: string): Promise<Collections[N] | null>;
  put<N extends Name>(name: N, item: Collections[N]): Promise<Collections[N]>;
  remove(name: Name, id: string): Promise<void>;
  saveFile(filename: string, bytes: Buffer, contentType: string): Promise<string>;
}

const seeds: { [N in Name]: () => Collections[N][] } = {
  products: () => seed.products,
  brands: () => seed.brands,
  categories: () => seed.categories,
  orders: () => [],
  campaigns: () => seed.campaigns,
  inquiries: () => [],
  reviews: () => [],
  subscribers: () => [],
  stores: () => seed.stores,
  users: () => [],
};

// ─────────────────────────────── File driver ───────────────────────────────
const DATA_DIR = path.join(process.cwd(), ".data");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

class FileDriver implements Driver {
  private cache = new Map<Name, Map<string, unknown>>();
  private queue: Promise<unknown> = Promise.resolve();

  private async load<N extends Name>(name: N): Promise<Map<string, Collections[N]>> {
    const hit = this.cache.get(name);
    if (hit) return hit as Map<string, Collections[N]>;
    const file = path.join(DATA_DIR, `${name}.json`);
    let items: Collections[N][];
    try {
      items = JSON.parse(await fs.readFile(file, "utf8"));
    } catch {
      items = structuredClone(seeds[name]()) as Collections[N][];
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.writeFile(file, JSON.stringify(items, null, 1));
    }
    const map = new Map(items.map((i) => [(i as { id: string }).id, i]));
    this.cache.set(name, map);
    return map;
  }

  private async flush(name: Name) {
    const map = this.cache.get(name)!;
    const file = path.join(DATA_DIR, `${name}.json`);
    const tmp = `${file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify([...map.values()], null, 1));
    await fs.rename(tmp, file);
  }

  /** Serialise writes so concurrent requests never interleave a read-modify-write. */
  private lock<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.queue.then(fn, fn);
    this.queue = run.catch(() => undefined);
    return run;
  }

  async list<N extends Name>(name: N) {
    return structuredClone([...(await this.load(name)).values()]);
  }
  async get<N extends Name>(name: N, id: string) {
    const v = (await this.load(name)).get(id);
    return v ? structuredClone(v) : null;
  }
  put<N extends Name>(name: N, item: Collections[N]) {
    return this.lock(async () => {
      (await this.load(name)).set((item as { id: string }).id, structuredClone(item));
      await this.flush(name);
      return item;
    });
  }
  remove(name: Name, id: string) {
    return this.lock(async () => {
      (await this.load(name)).delete(id);
      await this.flush(name);
    });
  }
  async saveFile(filename: string, bytes: Buffer) {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, filename), bytes);
    return `/api/uploads/${filename}`;
  }
}

// ───────────────────────────── Supabase driver ─────────────────────────────
class SupabaseDriver implements Driver {
  constructor(private sb: SupabaseClient, private bucket: string) {}
  private seeded = new Set<Name>();

  private async ensureSeed(name: Name) {
    if (this.seeded.has(name)) return;
    this.seeded.add(name);
    const items = seeds[name]();
    if (!items.length) return;
    const { count } = await this.sb.from(name).select("id", { count: "exact", head: true });
    if (count === 0) {
      await this.sb.from(name).upsert(items.map((i) => ({ id: (i as { id: string }).id, data: i })));
    }
  }
  async list<N extends Name>(name: N) {
    await this.ensureSeed(name);
    const { data, error } = await this.sb.from(name).select("data").limit(10000);
    if (error) throw error;
    return (data ?? []).map((r) => r.data as Collections[N]);
  }
  async get<N extends Name>(name: N, id: string) {
    await this.ensureSeed(name);
    const { data, error } = await this.sb.from(name).select("data").eq("id", id).maybeSingle();
    if (error) throw error;
    return (data?.data as Collections[N]) ?? null;
  }
  async put<N extends Name>(name: N, item: Collections[N]) {
    const { error } = await this.sb.from(name).upsert({ id: (item as { id: string }).id, data: item });
    if (error) throw error;
    return item;
  }
  async remove(name: Name, id: string) {
    const { error } = await this.sb.from(name).delete().eq("id", id);
    if (error) throw error;
  }
  async saveFile(filename: string, bytes: Buffer, contentType: string) {
    const { error } = await this.sb.storage.from(this.bucket).upload(filename, bytes, { contentType, upsert: true });
    if (error) throw error;
    return this.sb.storage.from(this.bucket).getPublicUrl(filename).data.publicUrl;
  }
}

export const supabaseConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

const g = globalThis as unknown as { __luxeDb?: Driver };
export const db: Driver =
  g.__luxeDb ??
  (g.__luxeDb = supabaseConfigured
    ? new SupabaseDriver(
        createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } }),
        process.env.SUPABASE_STORAGE_BUCKET || "product-images",
      )
    : new FileDriver());

// ───────────────────────────── Query helpers ─────────────────────────────
export async function getCatalog() {
  const [products, brands, categories] = await Promise.all([db.list("products"), db.list("brands"), db.list("categories")]);
  return {
    products: products.filter((p) => p.active).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    brands: brands.filter((b) => b.active).sort((a, b) => a.name.localeCompare(b.name)),
    categories: categories.sort((a, b) => a.sort - b.sort),
  };
}

export async function getProductBySlug(slug: string) {
  const all = await db.list("products");
  return all.find((p) => p.slug === slug && p.active) ?? null;
}

export function newId(prefix = "") {
  return prefix + crypto.randomUUID().replace(/-/g, "").slice(0, 16);
}
