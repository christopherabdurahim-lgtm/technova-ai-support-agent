/**
 * Seeds the database with the NOIRÉ demo catalogue.
 *
 *   npm run db:seed                  catalogue + settings + admin + demo customers/orders
 *   npm run db:seed -- --no-demo     catalogue + settings + admin only (for a real launch)
 *
 * The script REPLACES catalogue, order and review data. It refuses to run on a
 * database that already has orders unless --force is passed.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import { DEFAULT_SETTINGS } from "../src/config/store.defaults";
import { computeTotals } from "../src/lib/pricing";
import { generateOrderNumber, generateToken } from "../src/lib/ids";
import { CATEGORIES, COLLECTIONS, DEMO_CUSTOMERS, PRODUCTS, REVIEWER_NAMES, REVIEW_POOL } from "./seed-data";

const args = new Set(process.argv.slice(2));
const withDemo = !args.has("--no-demo");
const force = args.has("--force");

// Deterministic PRNG so every seed produces the same demo store.
let s = 20261217;
const rand = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
const between = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const client = postgres(url, { max: 1, prepare: false });
  const db = drizzle(client, { schema });

  const [{ n: realOrders }] = await db.execute<{ n: number }>(
    sql`select count(*)::int as n from orders where payment_provider is distinct from 'demo-seed'`,
  );
  if (realOrders > 0 && !force) {
    throw new Error(`Database has ${realOrders} real orders. Refusing to reseed without --force.`);
  }

  console.log("→ Clearing catalogue and order data");
  await db.execute(sql`truncate order_events, order_items, orders, reviews, wishlist_items, variants, products, collections, categories restart identity cascade`);

  console.log("→ Settings");
  await db
    .insert(schema.settings)
    .values({ key: "store", value: DEFAULT_SETTINGS })
    .onConflictDoNothing();

  console.log("→ Admin account");
  const adminEmail = (process.env.ADMIN_EMAIL ?? "admin@noire.store").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || adminPassword.length < 10) throw new Error("Set ADMIN_PASSWORD (10+ chars) in .env");
  await db
    .insert(schema.users)
    .values({ email: adminEmail, name: "Store Admin", passwordHash: await bcrypt.hash(adminPassword, 12), role: "admin" })
    .onConflictDoUpdate({
      target: schema.users.email,
      set: { role: "admin", passwordHash: await bcrypt.hash(adminPassword, 12) },
    });

  console.log("→ Categories & collections");
  const cats = await db
    .insert(schema.categories)
    .values(CATEGORIES.map((c, i) => ({ ...c, sortOrder: i })))
    .returning();
  const cols = await db
    .insert(schema.collections)
    .values(COLLECTIONS.map((c, i) => ({ ...c, sortOrder: i })))
    .returning();
  const catId = Object.fromEntries(cats.map((c) => [c.slug, c.id]));
  const colId = Object.fromEntries(cols.map((c) => [c.slug, c.id]));

  console.log("→ Products, variants & reviews");
  const now = Date.now();
  const createdProducts: { id: string; slug: string; name: string; price: number; image: string; variants: schema.Variant[] }[] = [];
  for (const [i, p] of PRODUCTS.entries()) {
    const createdAt = new Date(now - (PRODUCTS.length - i) * 86_400_000 * (p.isNew ? 0.3 : 2));
    const [row] = await db
      .insert(schema.products)
      .values({
        slug: p.slug,
        name: p.name,
        subtitle: p.subtitle,
        description: p.description,
        details: p.details,
        materials: p.materials,
        care: p.category === "accessories" || p.category === "bags"
          ? "Store in the dust bag provided. Keep away from moisture, perfume and direct sunlight."
          : "Professional dry clean recommended. Store on a shaped hanger, away from direct sunlight.",
        price: p.price,
        compareAtPrice: p.compareAtPrice ?? null,
        images: p.images,
        colors: p.colors,
        sizes: p.sizes,
        categoryId: catId[p.category],
        collectionId: colId[p.collection],
        featured: Boolean(p.featured),
        isNew: Boolean(p.isNew),
        createdAt,
        updatedAt: createdAt,
      })
      .returning();
    const vrows = p.colors.flatMap((c, ci) =>
      p.sizes.map((size, si) => ({
        productId: row.id,
        sku: `${p.slug.split("-").map((w) => w[0]).join("").toUpperCase()}-${c.name.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase()}-${size.replace(/\s+/g, "").toUpperCase()}-${i}${ci}${si}`,
        size,
        color: c.name,
        stock: p.stock ? p.stock(size, c.name, si) : between(2, 14),
      })),
    );
    const vs = await db.insert(schema.variants).values(vrows).returning();
    createdProducts.push({ id: row.id, slug: row.slug, name: row.name, price: row.price, image: row.images[0], variants: vs });

    const reviewCount = between(0, 6);
    if (reviewCount) {
      await db.insert(schema.reviews).values(
        Array.from({ length: reviewCount }, () => {
          const r = pick(REVIEW_POOL);
          return {
            productId: row.id,
            authorName: pick(REVIEWER_NAMES),
            rating: r.rating,
            title: r.title,
            body: r.body,
            createdAt: new Date(now - between(1, 120) * 86_400_000),
          };
        }),
      );
    }
  }

  if (withDemo) {
    console.log("→ Demo customers & historical orders");
    const demoHash = await bcrypt.hash("NoireDemo!2026", 12);
    const lockedHash = await bcrypt.hash(generateToken(), 4);
    const [demo] = await db
      .insert(schema.users)
      .values({ email: "demo@noire.store", name: "Ava Laurent", passwordHash: demoHash, phone: "+33 6 12 34 56 78" })
      .onConflictDoUpdate({ target: schema.users.email, set: { passwordHash: demoHash } })
      .returning();
    const customers = [
      { user: demo, city: "Paris", country: "France", postal: "75003" },
      ...(await Promise.all(
        DEMO_CUSTOMERS.map(async (c) => {
          const [u] = await db
            .insert(schema.users)
            .values({ email: c.email, name: c.name, passwordHash: lockedHash, createdAt: new Date(now - between(30, 200) * 86_400_000) })
            .onConflictDoUpdate({ target: schema.users.email, set: { name: c.name } })
            .returning();
          return { user: u, city: c.city, country: c.country, postal: c.postal };
        }),
      )),
    ];
    await db.delete(schema.addresses).where(eq(schema.addresses.userId, demo.id));
    await db.insert(schema.addresses).values({
      userId: demo.id, line1: "24 Rue Charlot", city: "Paris", postalCode: "75003", country: "France",
    });

    const methods = DEFAULT_SETTINGS.shippingMethods;
    for (let i = 0; i < 96; i++) {
      const daysAgo = Math.floor(Math.pow(rand(), 1.4) * 75);
      const createdAt = new Date(now - daysAgo * 86_400_000 - between(0, 86_000) * 1000);
      const c = i < 4 ? customers[0] : pick(customers);
      const lines = Array.from({ length: between(1, 3) }, () => {
        const p = pick(createdProducts);
        const v = pick(p.variants);
        return { p, v, qty: rand() > 0.85 ? 2 : 1 };
      });
      const subtotal = lines.reduce((a, l) => a + l.p.price * l.qty, 0);
      const method = pick(methods);
      const t = computeTotals({ subtotal, method, taxRate: DEFAULT_SETTINGS.taxRate, taxIncluded: DEFAULT_SETTINGS.taxIncluded });
      const cancelled = rand() < 0.05;
      const status: schema.Order["status"] = cancelled
        ? "cancelled"
        : daysAgo > 12 ? "delivered" : daysAgo > 5 ? "shipped" : daysAgo > 1 ? "processing" : "pending";
      const paymentMethod = rand() < 0.8 ? "card" : rand() < 0.5 ? "cod" : "bank_transfer";
      const paid = paymentMethod === "card" ? !cancelled : status === "delivered";
      const [o] = await db
        .insert(schema.orders)
        .values({
          number: generateOrderNumber(createdAt),
          accessToken: generateToken(),
          userId: c.user.id,
          email: c.user.email,
          customerName: c.user.name,
          phone: "+33 6 00 00 00 00",
          addressLine1: `${between(1, 120)} Avenue des Arts`,
          city: c.city,
          postalCode: c.postal,
          country: c.country,
          shippingMethod: method.id,
          shippingLabel: method.label,
          currency: DEFAULT_SETTINGS.currency,
          subtotal: t.subtotal,
          shippingTotal: t.shipping,
          taxTotal: t.tax,
          total: t.total,
          status,
          paymentStatus: paid ? "paid" : cancelled ? "failed" : "unpaid",
          paymentMethod,
          paymentProvider: "demo-seed",
          paymentReference: "demo-seed",
          trackingNumber: status === "shipped" || status === "delivered" ? `FR${between(100000000, 999999999)}` : null,
          stockReleased: cancelled,
          createdAt,
          updatedAt: createdAt,
        })
        .returning();
      await db.insert(schema.orderItems).values(
        lines.map((l) => ({
          orderId: o.id, productId: l.p.id, variantId: l.v.id, name: l.p.name, slug: l.p.slug, image: l.p.image,
          size: l.v.size, color: l.v.color, sku: l.v.sku, unitPrice: l.p.price, quantity: l.qty,
        })),
      );
      await db.insert(schema.orderEvents).values({ orderId: o.id, message: "Demo order created by seed script", createdAt });
    }
  }

  console.log(`✓ Seed complete: ${PRODUCTS.length} products, ${CATEGORIES.length} categories, ${COLLECTIONS.length} collections`);
  console.log(`  Admin: ${adminEmail}`);
  if (withDemo) console.log("  Demo customer: demo@noire.store / NoireDemo!2026");
  await client.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
