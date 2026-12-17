/**
 * End-to-end smoke test for the whole store, against a running server.
 *
 *   npm run build && npm start      # or npm run dev
 *   npm run test:e2e                # BASE_URL defaults to http://localhost:3000
 *
 * Needs a seeded database (npm run db:setup) and ADMIN_EMAIL / ADMIN_PASSWORD in .env.
 * It creates real rows (a guest order, a customer, a product) and cleans the
 * product up again; run it against a development database, never production.
 */
import "dotenv/config";
import { chromium, devices } from "playwright";
import postgres from "postgres";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const ADMIN = { email: process.env.ADMIN_EMAIL ?? "admin@noire.store", password: process.env.ADMIN_PASSWORD ?? "" };
const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false });

let failures = 0;
const results = [];
async function step(name, fn) {
  const t = Date.now();
  try {
    await fn();
    results.push(`  ✓ ${name} (${Date.now() - t}ms)`);
  } catch (e) {
    failures++;
    results.push(`  ✗ ${name}\n      ${String(e?.message ?? e).split("\n").slice(0, 4).join("\n      ")}`);
  }
  console.log(results.at(-1));
}
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const priceOf = (s) => Number(s.replace(/[^\d.,]/g, "").replace(/,(?=\d{3})/g, "").replace(",", "."));

const browser = await chromium.launch();
const pageErrors = [];
function watch(page, label) {
  page.on("pageerror", (e) => pageErrors.push(`[${label}] ${page.url()} — ${e.message}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    // WebGL is unavailable in some headless environments; the site falls back to images by design.
    if (/WebGL|THREE\.WebGLRenderer|GL_|favicon/.test(t)) return;
    pageErrors.push(`[${label}] ${page.url()} — console: ${t.slice(0, 200)}`);
  });
  return page;
}

async function login(page, email, password, next = "/account") {
  await page.goto(`${BASE}/login?next=${encodeURIComponent(next)}`, { waitUntil: "networkidle" });
  await page.fill("[data-testid=auth-email]", email);
  await page.fill("[data-testid=auth-password]", password);
  await page.click("[data-testid=auth-submit]");
  await page.waitForURL((u) => u.pathname === next, { timeout: 20000 });
}

console.log(`NOIRÉ e2e → ${BASE}\n`);

/* ── 1. every internal link resolves ─────────────────────────────────── */
const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = watch(await desktop.newPage(), "desktop");

await step("all internal links on key pages return 200", async () => {
  const seen = new Set();
  for (const p of ["/", "/shop", "/collections", "/about", "/contact", "/cart", "/wishlist"]) {
    await page.goto(BASE + p, { waitUntil: "domcontentloaded" });
    const hrefs = await page.$$eval("a[href^='/']", (as) => as.map((a) => a.getAttribute("href")));
    hrefs.forEach((h) => seen.add(h.split("#")[0]));
  }
  const product = [...seen].find((h) => h.startsWith("/product/"));
  if (product) {
    await page.goto(BASE + product, { waitUntil: "domcontentloaded" });
    (await page.$$eval("a[href^='/']", (as) => as.map((a) => a.getAttribute("href")))).forEach((h) => seen.add(h.split("#")[0]));
  }
  const bad = [];
  for (const h of seen) {
    if (!h || h.startsWith("/uploads/")) continue;
    const r = await page.request.get(BASE + h, { maxRedirects: 5 });
    if (r.status() >= 400) bad.push(`${h} → ${r.status()}`);
  }
  assert(seen.size > 25, `only found ${seen.size} links`);
  assert(bad.length === 0, `broken links:\n${bad.join("\n")}`);
});

await step("SEO endpoints respond (sitemap, robots, OG image, manifest)", async () => {
  for (const p of ["/sitemap.xml", "/robots.txt", "/opengraph-image", "/manifest.webmanifest", "/icon.svg"]) {
    const r = await page.request.get(BASE + p);
    assert(r.ok(), `${p} → ${r.status()}`);
  }
  const sm = await (await page.request.get(`${BASE}/sitemap.xml`)).text();
  assert(sm.includes("/product/"), "sitemap has no products");
});

await step("search API returns products", async () => {
  const r = await (await page.request.get(`${BASE}/api/search?q=coat`)).json();
  assert(Array.isArray(r.items) && r.items.length > 0, `no results: ${JSON.stringify(r).slice(0, 120)}`);
});

/* ── 2. shop filters & sorting ───────────────────────────────────────── */
await step("shop: category filter, price sort and in-stock filter", async () => {
  await page.goto(`${BASE}/shop`, { waitUntil: "networkidle" });
  const all = await page.locator("[data-testid=product-card]").count();
  assert(all > 0, "no products on /shop");
  await page.click("[data-testid=filter-category-outerwear]");
  await page.waitForURL(/category=outerwear/);
  await page.waitForLoadState("networkidle");
  const outer = await page.locator("[data-testid=product-card]").count();
  assert(outer > 0, "outerwear filter returned nothing");
  const expected = (await sql`select p.slug from products p join categories c on c.id = p.category_id where c.slug = 'outerwear' and p.status = 'active'`).length;
  // The URL updates before the new grid streams in: wait until the grid has settled on the filtered set.
  await page.waitForFunction((n) => new Set([...document.querySelectorAll("[data-testid=product-card] a[href^='/product/']")].map((a) => a.getAttribute("href"))).size === Math.min(n, 12), expected, { timeout: 10000 });
  const cats = await page.$$eval("[data-testid=product-card] a[href^='/product/']", (as) => [...new Set(as.map((a) => a.getAttribute("href")))]);
  const [{ n }] = await sql`select count(*)::int as n from products p join categories c on c.id = p.category_id where c.slug = 'outerwear' and p.status = 'active' and p.slug = any(${cats.map((h) => h.replace("/product/", ""))})`;
  assert(n === cats.length, `non-outerwear products in filtered grid (${n}/${cats.length})`);
  await page.selectOption("[data-testid=sort-select]", "price-asc");
  await page.waitForURL(/sort=price-asc/);
  await page.waitForLoadState("networkidle");
  await page.waitForFunction(() => {
    const p = [...document.querySelectorAll("[data-testid=product-card][data-price]")].map((e) => Number(e.getAttribute("data-price")));
    return p.length > 1 && p.every((x, i) => i === 0 || p[i - 1] <= x);
  }, null, { timeout: 10000 }).catch(() => {});
  const prices = await page.$$eval("[data-testid=product-card][data-price]", (els) => els.map((e) => Number(e.getAttribute("data-price"))));
  assert(prices.length > 1, "no data-price attributes on cards");
  assert(prices.every((p, i) => i === 0 || prices[i - 1] <= p), `not ascending: ${prices}`);
});

/* ── 3. product → bag → checkout (guest, pay on delivery) ────────────── */
let orderNumber = "";
await step("PDP: choose size, add to bag, change quantity, remove, re-add", async () => {
  const [prod] = await sql`
    select p.slug, v.id, v.size, v.color, v.stock from products p join variants v on v.product_id = p.id
    where p.status = 'active' and v.stock >= 5 and jsonb_array_length(p.colors) = 1 order by p.name limit 1`;
  assert(prod, "no product with stock ≥ 5 and a single colour");
  globalThis.testVariant = prod;
  await page.goto(`${BASE}/product/${prod.slug}`, { waitUntil: "networkidle" });
  await page.click(`[data-testid="size-${prod.size}"]`);
  await page.click("[data-testid=add-to-bag]");
  await page.waitForSelector("[data-testid=cart-line]");
  assert((await page.textContent("[data-testid=cart-count]"))?.trim() === "1", "cart count not 1");
  const one = priceOf(await page.textContent("[data-testid=cart-subtotal]"));
  await page.click("[role=dialog] [aria-label='Increase quantity']");
  await page.waitForFunction(() => document.querySelector("[data-testid=cart-count]")?.textContent?.trim() === "2");
  const two = priceOf(await page.textContent("[data-testid=cart-subtotal]"));
  assert(Math.abs(two - one * 2) < 0.01, `subtotal ${one} → ${two}`);
  await page.click("[role=dialog] [data-testid=cart-line] >> text=Remove");
  await page.waitForSelector("[data-testid=cart-line]", { state: "detached" });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(600);
  await page.click(`[data-testid="size-${prod.size}"]`);
  await page.click("[data-testid=add-to-bag]");
  await page.waitForSelector("[data-testid=cart-line]");
});

await step("bag persists across reloads", async () => {
  await page.goto(`${BASE}/cart`, { waitUntil: "networkidle" });
  assert(await page.locator("[data-testid=cart-page-line]").count() === 1, "cart page lost the item");
});

await step("guest checkout with pay-on-delivery creates an unpaid order and reserves stock", async () => {
  const v = globalThis.testVariant;
  await page.goto(`${BASE}/checkout`, { waitUntil: "networkidle" });
  // Validation: submitting empty shows errors, no order is created.
  await page.click("[data-testid=place-order]");
  await page.waitForSelector("[aria-invalid=true]");
  const fill = { email: "e2e.guest@example.com", customerName: "E2E Guest", phone: "+33 6 11 22 33 44", addressLine1: "1 Rue de Test", city: "Paris", postalCode: "75001" };
  for (const [k, val] of Object.entries(fill)) await page.fill(`#f-${k}`, val);
  await page.click("[data-testid=pay-cod]");
  await page.click("[data-testid=place-order]");
  await page.waitForURL(/\/checkout\/success/, { timeout: 30000 });
  await page.waitForSelector("[data-testid=order-confirmed]");
  orderNumber = new URL(page.url()).searchParams.get("order");
  const [o] = await sql`select o.status, o.payment_status, o.payment_method, (select sum(quantity) from order_items where order_id = o.id)::int as qty from orders o where number = ${orderNumber}`;
  assert(o, `order ${orderNumber} not in DB`);
  assert(o.payment_status === "unpaid" && o.payment_method === "cod" && o.status === "pending", JSON.stringify(o));
  const [{ stock }] = await sql`select stock from variants where id = ${v.id}`;
  assert(stock === v.stock - 1, `stock ${v.stock} → ${stock}`);
  assert(await page.locator("[data-testid=cart-count]").count() === 0 || (await page.textContent("[data-testid=cart-count]")).trim() === "0", "bag not cleared after order");
});

await step("order confirmation is private (no token → not found)", async () => {
  const r = await page.request.get(`${BASE}/checkout/success?order=${orderNumber}`);
  const body = await r.text();
  assert(!body.includes("1 Rue de Test"), "order address leaked without token");
});

await step("card payment is not offered without a payment provider", async () => {
  if (process.env.STRIPE_SECRET_KEY) return;
  await page.goto(`${BASE}/product/${globalThis.testVariant.slug}`, { waitUntil: "networkidle" });
  await page.click(`[data-testid="size-${globalThis.testVariant.size}"]`);
  await page.click("[data-testid=add-to-bag]");
  await page.goto(`${BASE}/checkout`, { waitUntil: "networkidle" });
  assert(await page.locator("[data-testid=pay-card] input:disabled").count() === 1, "card radio should be disabled");
});

/* ── 3b. engagement: wishlist, newsletter, contact ───────────────────── */
await step("wishlist: save from PDP and see it on /wishlist", async () => {
  const v = globalThis.testVariant;
  await page.goto(`${BASE}/product/${v.slug}`, { waitUntil: "networkidle" });
  await page.locator("button[aria-label^='Save '][aria-label$='to wishlist']").first().click();
  await page.goto(`${BASE}/wishlist`, { waitUntil: "networkidle" });
  await page.waitForSelector(`[data-testid=product-card] a[href='/product/${v.slug}']`, { timeout: 10000 });
});

const nlEmail = `e2e.news+${Date.now()}@example.com`;
await step("newsletter: footer signup is stored", async () => {
  await page.fill("#newsletter-email", nlEmail);
  await page.click("button[aria-label=Subscribe]");
  await page.waitForSelector("footer [role=status]");
  const rows = await sql`select 1 from newsletter_subscribers where email = ${nlEmail}`;
  assert(rows.length === 1, "subscriber not stored");
});

const contactSubject = `E2E question ${Date.now()}`;
await step("contact form: validation keeps input, then message reaches admin inbox", async () => {
  await page.goto(`${BASE}/contact`, { waitUntil: "networkidle" });
  await page.fill("#c-name", "E2E Visitor");
  await page.fill("#c-email", "not-an-email");
  await page.fill("#c-subject", contactSubject);
  await page.fill("#c-message", "Do you ship the Atelier suit to Lisbon? Thank you.");
  await page.click("[data-testid=contact-submit]");
  await page.waitForSelector("#c-email[aria-invalid=true]");
  assert((await page.inputValue("#c-message")).includes("Lisbon"), "message text was lost after a validation error");
  await page.fill("#c-email", "e2e.visitor@example.com");
  await page.click("[data-testid=contact-submit]");
  await page.waitForSelector("[data-testid=contact-success]");
  const rows = await sql`select 1 from contact_messages where subject = ${contactSubject}`;
  assert(rows.length === 1, "contact message not stored");
});

/* ── 4. accounts ─────────────────────────────────────────────────────── */
const email = `e2e+${Date.now()}@example.com`;
await step("register → account → logout → login; wrong password rejected", async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const p = watch(await ctx.newPage(), "account");
  await p.goto(`${BASE}/register`, { waitUntil: "networkidle" });
  await p.fill("#name", "E2E Customer");
  await p.fill("[data-testid=auth-email]", email);
  await p.fill("[data-testid=auth-password]", "short");
  await p.click("[data-testid=auth-submit]");
  await p.waitForSelector("[data-testid=auth-error], [aria-invalid=true]");
  await p.fill("[data-testid=auth-password]", "Sup3rSecret!");
  await p.click("[data-testid=auth-submit]");
  await p.waitForURL((u) => u.pathname === "/account", { timeout: 20000 });
  assert((await p.textContent("main")).includes("E2E"), "account page doesn't greet the user");
  const admin = await p.request.get(`${BASE}/admin`, { maxRedirects: 0 });
  assert(admin.status() >= 300 && admin.status() < 400, `customer reached /admin (${admin.status()})`);
  await p.click("[data-testid=logout]");
  await p.waitForURL((u) => u.pathname === "/");
  await p.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await p.fill("[data-testid=auth-email]", email);
  await p.fill("[data-testid=auth-password]", "wrong-password1");
  await p.click("[data-testid=auth-submit]");
  await p.waitForSelector("[data-testid=auth-error]");
  await login(p, email, "Sup3rSecret!");
  // Signed-in customers can review; the review shows on the product page.
  const v = globalThis.testVariant;
  await p.goto(`${BASE}/product/${v.slug}#reviews`, { waitUntil: "networkidle" });
  await p.click("[data-testid=write-review]");
  await p.click("[aria-label='5 stars']");
  await p.fill("#r-title", "E2E review title");
  await p.fill("#r-body", "Beautifully cut, true to size and the fabric feels wonderful.");
  await p.click("#reviews button[type=submit], #reviews form button:not([type=button])");
  await p.waitForSelector("#reviews [role=status]:has-text('review is live')");
  await p.reload({ waitUntil: "networkidle" });
  assert((await p.textContent("#reviews")).includes("E2E review title"), "review not shown on PDP");
  await ctx.close();
});

await step("account pages require sign-in", async () => {
  const ctx = await browser.newContext();
  const r = await (await ctx.newPage()).request.get(`${BASE}/account/orders`, { maxRedirects: 0 });
  assert(r.status() >= 300 && r.status() < 400 && (r.headers().location ?? "").includes("/login"), `got ${r.status()}`);
  await ctx.close();
});

/* ── 5. admin ────────────────────────────────────────────────────────── */
await step("admin: dashboard and every section render", async () => {
  assert(ADMIN.password, "ADMIN_PASSWORD missing from env");
  await login(page, ADMIN.email, ADMIN.password, "/admin");
  for (const p of ["/admin", "/admin/analytics?range=90", "/admin/orders", "/admin/products", "/admin/inventory", "/admin/catalog", "/admin/customers", "/admin/messages", "/admin/settings"]) {
    const r = await page.goto(BASE + p, { waitUntil: "domcontentloaded" });
    assert(r.ok(), `${p} → ${r.status()}`);
  }
});

await step("admin: fulfil the e2e order (status, tracking, payment) and it shows in history", async () => {
  const [o] = await sql`select id from orders where number = ${orderNumber}`;
  await page.goto(`${BASE}/admin/orders/${o.id}`, { waitUntil: "networkidle" });
  await page.selectOption("[data-testid=order-status]", "shipped");
  await page.fill("[data-testid=order-tracking]", "E2E-TRACK-1");
  await page.selectOption("[data-testid=order-payment]", "paid");
  await page.click("[data-testid=order-save]");
  await page.waitForSelector("[data-testid=order-message]:has-text('Order updated')");
  const [row] = await sql`select status, payment_status, tracking_number from orders where id = ${o.id}`;
  assert(row.status === "shipped" && row.payment_status === "paid" && row.tracking_number === "E2E-TRACK-1", JSON.stringify(row));
  await page.reload({ waitUntil: "networkidle" });
  assert((await page.textContent("[data-testid=order-history]")).includes("E2E-TRACK-1"), "history missing tracking event");
});

await step("admin: cancelling an order returns its stock", async () => {
  const v = globalThis.testVariant;
  const [o] = await sql`select id from orders where number = ${orderNumber}`;
  page.once("dialog", (d) => d.accept());
  await page.selectOption("[data-testid=order-status]", "cancelled");
  await page.click("[data-testid=order-save]");
  await page.waitForSelector("[data-testid=order-message]:has-text('Order updated')");
  const [{ stock }] = await sql`select stock from variants where id = ${v.id}`;
  assert(stock === v.stock, `stock not returned: ${stock} (expected ${v.stock})`);
  const [{ stock_released }] = await sql`select stock_released from orders where id = ${o.id}`;
  assert(stock_released, "stock_released flag not set");
});

const productName = `E2E Test Jacket ${Date.now()}`;
await step("admin: create a product → visible in shop → edit → delete", async () => {
  await page.goto(`${BASE}/admin/products/new`, { waitUntil: "networkidle" });
  await page.click("[data-testid=save-product]");
  await page.waitForSelector("[data-testid=product-form-message]");
  await page.fill("[data-testid=p-name]", productName);
  await page.fill("[data-testid=p-price]", "345");
  await page.fill("[data-testid=p-image-url]", "/images/products/obsidian-biker-2.jpg");
  await page.click("text=Add >> nth=0");
  await page.fill('[data-testid="stock-Black-M"]', "4");
  await page.selectOption("#p-status", "active");
  await page.click("[data-testid=save-product]");
  await page.waitForURL(/\/admin\/products\/[0-9a-f-]{36}/, { timeout: 20000 });
  const id = page.url().split("/").pop().split("?")[0];
  const [p] = await sql`select slug, price, status from products where id = ${id}`;
  assert(p && p.price === 34500 && p.status === "active", JSON.stringify(p));
  const [{ n }] = await sql`select sum(stock)::int as n from variants where product_id = ${id}`;
  assert(n === 4, `variant stock ${n}`);

  const shop = await desktop.newPage();
  await shop.goto(`${BASE}/shop?q=${encodeURIComponent("E2E Test Jacket")}`, { waitUntil: "networkidle" });
  assert((await shop.locator("[data-testid=product-card]").count()) >= 1, "new product not in shop");
  const pdp = await shop.goto(`${BASE}/product/${p.slug}`);
  assert(pdp.ok(), "PDP for new product failed");
  await shop.close();

  await page.fill("[data-testid=p-price]", "299");
  await page.click("[data-testid=save-product]");
  await page.waitForSelector("[data-testid=product-form-message]:has-text('saved')");
  const [{ price }] = await sql`select price from products where id = ${id}`;
  assert(price === 29900, `price ${price}`);

  page.once("dialog", (d) => d.accept());
  await page.click("[data-testid=delete-product]");
  await page.waitForURL(/\/admin\/products\?notice=deleted/);
  const gone = await sql`select 1 from products where id = ${id}`;
  assert(gone.length === 0, "product not deleted");
});

await step("admin: inventory inline stock edit persists", async () => {
  const [v] = await sql`select v.id, v.stock from variants v join products p on p.id = v.product_id where p.status = 'active' order by v.sku limit 1`;
  await page.goto(`${BASE}/admin/inventory`, { waitUntil: "networkidle" });
  const input = page.locator("[data-testid=stock-input]").first();
  const original = await input.inputValue();
  await input.fill(String(Number(original) + 3));
  await input.press("Enter");
  await page.waitForSelector("[aria-label=Saved]");
  await input.fill(original);
  await input.press("Enter");
  await page.waitForTimeout(800);
  const [after] = await sql`select stock from variants where id = ${v.id}`;
  assert(after.stock === v.stock, `stock drifted ${v.stock} → ${after.stock}`);
});

await step("admin: store settings save and reach the storefront", async () => {
  await page.goto(`${BASE}/admin/settings`, { waitUntil: "networkidle" });
  const field = page.locator("[data-testid=s-announcement]");
  const original = await field.inputValue();
  await field.fill("E2E announcement — settings are live");
  await page.click("[data-testid=save-settings]");
  await page.waitForSelector("[data-testid=settings-message]:has-text('Settings saved')");
  const store = await desktop.newPage();
  await store.goto(BASE, { waitUntil: "domcontentloaded" });
  assert((await store.content()).includes("E2E announcement"), "announcement not on storefront");
  await store.close();
  await field.fill(original);
  await page.click("[data-testid=save-settings]");
  await page.waitForSelector("[data-testid=settings-message]:has-text('Settings saved')");
});

await step("admin APIs reject anonymous requests", async () => {
  const anon = await browser.newContext();
  const p = await anon.newPage();
  for (const u of ["/api/admin/orders/export", "/api/admin/newsletter/export"]) {
    const r = await p.request.get(BASE + u);
    assert(r.status() === 401, `${u} → ${r.status()}`);
  }
  const up = await p.request.post(`${BASE}/api/admin/upload`, { multipart: { file: { name: "x.png", mimeType: "image/png", buffer: Buffer.from("x") } } });
  assert(up.status() === 401 || up.status() === 403, `upload → ${up.status()}`);
  await anon.close();
});
await desktop.close();

/* ── 6. mobile ───────────────────────────────────────────────────────── */
await step("mobile: menu, filter sheet, add to bag from PDP", async () => {
  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  const m = watch(await ctx.newPage(), "mobile");
  await m.goto(BASE, { waitUntil: "networkidle" });
  await m.click("[aria-label='Open menu']");
  await m.waitForSelector("[aria-label=Mobile] a[href='/shop']");
  await m.click("[aria-label=Mobile] a[href='/shop']");
  await m.waitForURL(/\/shop/);
  await m.waitForLoadState("networkidle");
  await m.click("[data-testid=open-filters]");
  await m.click("[role=dialog][aria-label=Filters] [data-testid=filter-instock]");
  await m.click("[data-testid=apply-filters]");
  await m.waitForURL(/inStock|stock/);
  const overflow = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert(overflow <= 1, `horizontal overflow ${overflow}px on /shop`);
  const v = globalThis.testVariant;
  await m.goto(`${BASE}/product/${v.slug}`, { waitUntil: "networkidle" });
  await m.click(`[data-testid="size-${v.size}"]`);
  await m.locator("[data-testid=add-to-bag]").first().click();
  await m.waitForSelector("[data-testid=cart-line]");
  for (const p of ["/", "/checkout", "/collections", "/about"]) {
    await m.goto(BASE + p, { waitUntil: "networkidle" });
    const o = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert(o <= 1, `horizontal overflow ${o}px on ${p}`);
  }
  await ctx.close();
});

await step("no uncaught page errors during the run", async () => {
  assert(pageErrors.length === 0, pageErrors.slice(0, 8).join("\n"));
});

/* cleanup: the test customer and the (already cancelled, stock-returned) guest order */
await sql`delete from users where email = ${email}`;
await sql`delete from orders where email = 'e2e.guest@example.com' and status = 'cancelled'`;
await sql`delete from reviews where title = 'E2E review title'`;
await sql`delete from newsletter_subscribers where email = ${nlEmail}`;
await sql`delete from contact_messages where subject = ${contactSubject}`;
await browser.close();
await sql.end();
console.log(`\n${results.length - failures}/${results.length} passed`);
process.exit(failures ? 1 : 0);
