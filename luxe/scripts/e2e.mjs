// End-to-end smoke test of every major flow. Usage: node scripts/e2e.mjs [baseUrl]
// Requires the app running (npm run dev / npm start) in local file mode.
import { createRequire } from "module";
const { chromium } = createRequire(import.meta.url)("playwright");

const base = process.argv[2] || "http://localhost:3000";
const results = [];
const step = async (name, fn) => {
  try {
    await fn();
    results.push(["✓", name]);
    console.log("✓", name);
  } catch (e) {
    results.push(["✗", name, e.message.split("\n")[0]]);
    console.log("✗", name, "—", e.message.split("\n")[0]);
  }
};
const expect = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
await ctx.addCookies([{ name: "luxe_locale", value: "en", url: base }]);
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const go = (p) => page.goto(base + p, { waitUntil: "networkidle", timeout: 90000 });
let orderNumber = "";

await step("home renders hero + sections", async () => {
  await go("/");
  await page.getByRole("heading", { level: 1 }).waitFor();
  expect((await page.locator("h1").innerText()).toLowerCase().includes("signature"), "headline missing");
  expect(await page.getByTestId("hero-explore").isVisible(), "CTA missing");
});

await step("language switch to Russian and back", async () => {
  await page.getByRole("button", { name: "ru", exact: true }).first().click();
  await page.waitForFunction(() => document.documentElement.lang === "ru");
  await page.waitForTimeout(800);
  expect((await page.locator("h1").innerText()).includes("подпись"), "ru headline missing");
  await page.getByRole("button", { name: "en", exact: true }).first().click();
  await page.waitForTimeout(800);
});

await step("collection filters, search and sort", async () => {
  await go("/collection");
  const all = await page.getByTestId("product-card").count();
  expect(all >= 20, `expected catalogue, got ${all}`);
  await go("/collection?gender=women");
  const women = await page.getByTestId("product-card").count();
  expect(women > 0 && women < all, "gender filter");
  await go("/collection?brand=creed");
  expect((await page.getByTestId("product-card").count()) === 2, "brand filter");
  await go("/collection?q=oud");
  expect((await page.getByTestId("product-card").count()) >= 3, "search");
  await go("/collection?sort=price-asc");
  await page.waitForTimeout(500);
});

await step("global search overlay", async () => {
  await go("/");
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByTestId("search-input").fill("baccarat");
  await page.getByRole("link", { name: /Baccarat Rouge 540/ }).first().waitFor();
  await page.keyboard.press("Escape");
});

await step("product page: sizes, pyramid, wishlist, add to bag", async () => {
  await go("/product/mfk-baccarat-rouge-540-edp");
  await page.getByRole("heading", { name: "Baccarat Rouge 540" }).waitFor();
  const p1 = await page.getByTestId("pdp-price").innerText();
  await page.getByTestId("size-200").click();
  const p2 = await page.getByTestId("pdp-price").innerText();
  expect(p1 !== p2, "price did not change with size");
  await page.getByText("Saffron").first().scrollIntoViewIfNeeded();
  await page.getByTestId("pdp-wishlist").click();
  await page.getByTestId("size-70").click();
  await page.getByTestId("add-to-bag").click();
  await page.getByRole("dialog", { name: "Your bag" }).waitFor();
});

await step("cart: change quantity, persist across reload", async () => {
  await page.getByRole("dialog", { name: "Your bag" }).getByRole("button", { name: "+" }).click();
  await page.waitForTimeout(300);
  await page.reload({ waitUntil: "networkidle" });
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("luxe-shop")).state.cart);
  expect(stored.length === 1 && stored[0].qty === 2, "cart not persisted: " + JSON.stringify(stored));
});

await step("wishlist + compare pages", async () => {
  await go("/wishlist");
  await page.getByTestId("product-card").first().waitFor();
  await go("/product/creed-aventus-edp");
  await page.getByRole("button", { name: "Compare" }).last().click();
  await go("/compare");
  await page.getByText("Top notes").waitFor();
});

await step("gift card to bag", async () => {
  await go("/gift-cards");
  await page.getByTestId("add-giftcard").click();
  await page.getByRole("dialog", { name: "Your bag" }).waitFor();
});

await step("checkout: validation, promo, place order", async () => {
  await go("/checkout");
  await page.getByTestId("place-order").click();
  await page.getByText(/valid Uzbekistan number/).waitFor();
  await page.getByTestId("co-name").fill("Test Client");
  await page.getByTestId("co-phone").fill("901234567");
  await page.getByTestId("co-region").selectOption("samarkand");
  await page.getByTestId("co-city").fill("Samarkand");
  await page.getByTestId("co-street").fill("Registan street 1, apt 2");
  expect(await page.getByTestId("pay-click").isDisabled(), "Click must be disabled without credentials");
  await page.getByTestId("co-promo").fill("WELCOME10");
  await page.getByRole("button", { name: "Apply" }).click();
  await page.getByText(/Code applied/).waitFor();
  await page.getByTestId("place-order").click();
  await page.waitForURL(/\/order\/o_/, { timeout: 30000 });
  orderNumber = await page.getByTestId("order-number").innerText();
  expect(/^LX-\d{6}-\d{5}$/.test(orderNumber), "order number " + orderNumber);
  const cart = await page.evaluate(() => JSON.parse(localStorage.getItem("luxe-shop")).state.cart);
  expect(cart.length === 0, "cart not cleared");
});

await step("server rejects tampered prices / unknown items", async () => {
  const r = await page.request.post(base + "/api/orders", { data: { lines: [{ kind: "product", productId: "nope", ml: 1, qty: 1 }], customer: { name: "X Y", phone: "+998901234567" }, address: { region: "tashkent-city", city: "T", street: "Street 1" }, delivery: "courier", paymentMethod: "cash" } });
  expect(r.status() === 422, "expected 422, got " + r.status());
  const r2 = await page.request.post(base + "/api/orders", { data: { lines: [{ kind: "product", productId: "dior-sauvage-edp", ml: 100, qty: 1 }], customer: { name: "X Y", phone: "+998901234567" }, address: { region: "tashkent-city", city: "T", street: "Street 1" }, delivery: "courier", paymentMethod: "payme" } });
  expect(r2.status() === 400, "online payment without credentials must be refused, got " + r2.status());
});

await step("order tracking by number + phone", async () => {
  await go("/track");
  await page.getByTestId("track-number").fill(orderNumber);
  await page.getByTestId("track-phone").fill("90 123 45 67");
  await page.getByRole("button", { name: "Find order" }).click();
  await page.getByTestId("order-number").waitFor();
});

await step("scent finder recommends from catalogue", async () => {
  await go("/finder");
  await page.getByTestId("finder-start").click();
  await page.getByTestId("opt-women").click();
  await page.getByTestId("opt-niche").click();
  await page.getByTestId("finder-next").click();
  for (const o of ["sweet", "evening", "special", "strong", "b4"]) {
    await page.getByTestId(`opt-${o}`).click();
    await page.waitForTimeout(700);
  }
  await page.getByTestId("finder-results").waitFor();
  expect((await page.getByTestId("finder-results").locator("a[href^='/product/']").count()) >= 3, "no results");
});

await step("review submission (moderated)", async () => {
  await go("/product/dior-sauvage-edp");
  await page.getByTestId("write-review").click();
  await page.getByPlaceholder("Your name").fill("Aziza");
  await page.getByPlaceholder("Your impression").fill("Beautiful projection and a clean, elegant drydown.");
  await page.getByRole("button", { name: "Submit" }).click();
  await page.getByText(/after moderation/).waitFor();
});

await step("contact inquiry + newsletter", async () => {
  await go("/contact");
  await page.locator("input[name=name]").fill("Test Client");
  await page.locator("input[name=email]").fill("client@example.com");
  await page.locator("textarea[name=message]").fill("Do you offer engraving?");
  await page.getByRole("button", { name: "Send message" }).click();
  await page.getByText(/concierge will contact/).waitFor();
  const r = await page.request.post(base + "/api/newsletter", { data: { email: "news@example.com" } });
  expect(r.ok(), "newsletter");
});

await step("admin is protected", async () => {
  const r = await page.request.get(base + "/api/admin/orders");
  expect(r.status() === 401, "expected 401, got " + r.status());
  await go("/admin");
  expect(page.url().includes("/account/login"), "not redirected");
});

await step("admin login → dashboard → update order status", async () => {
  await page.getByTestId("auth-email").fill("admin@luxe.local");
  await page.getByTestId("auth-password").fill("luxe-admin-demo");
  await page.getByTestId("auth-submit").click();
  await page.waitForURL(/\/admin/);
  await page.getByRole("heading", { name: "Dashboard" }).waitFor();
  await go("/admin/orders");
  await page.getByText(orderNumber).click();
  await page.getByTestId("admin-order-status").selectOption("confirmed");
  let o;
  for (let i = 0; i < 20; i++) {
    o = (await (await page.request.get(base + "/api/admin/orders")).json()).find((x) => x.number === orderNumber);
    if (o.status === "confirmed") break;
    await page.waitForTimeout(250);
  }
  expect(o.status === "confirmed" && o.history.length === 2, "status not updated");
  const bad = await page.request.patch(base + `/api/admin/orders/${o.id}`, { data: { paymentStatus: "paid" }, headers: { origin: base } });
  expect(bad.ok(), "cash order can be marked paid by staff");
});

await step("admin creates, edits and deletes a perfume", async () => {
  await go("/admin/products");
  await page.getByTestId("admin-new-product").click();
  await page.getByTestId("p-name").fill("Test Accord");
  await page.getByTestId("p-brand").selectOption("montale");
  await page.getByTestId("p-price-0").fill("1234000");
  await page.getByTestId("p-save").click();
  await page.getByText("Test Accord").first().waitFor();
  const list = await (await page.request.get(base + "/api/admin/products")).json();
  const p = list.find((x) => x.name === "Test Accord");
  expect(p && p.variants[0].price === 1234000, "product not saved");
  const del = await page.request.delete(base + `/api/admin/products/${p.id}`, { headers: { origin: base } });
  expect(del.ok(), "delete failed");
});

await step("admin approves review → visible on product page", async () => {
  const reviews = await (await page.request.get(base + "/api/admin/reviews")).json();
  const r = reviews.find((x) => x.name === "Aziza");
  await page.request.patch(base + `/api/admin/reviews/${r.id}`, { data: { approved: true }, headers: { origin: base } });
  await go("/product/dior-sauvage-edp");
  await page.getByText("Beautiful projection").waitFor();
});

await step("payment callbacks reject unsigned requests", async () => {
  const pm = await page.request.post(base + "/api/payments/payme", { data: { id: 1, method: "CheckPerformTransaction", params: {} } });
  expect((await pm.json()).error.code === -32504, "payme auth");
  const ck = await page.request.post(base + "/api/payments/click/prepare", { form: { click_trans_id: "1", merchant_trans_id: "x", sign_string: "bad" } });
  expect((await ck.json()).error < 0, "click must reject");
});

await step("no uncaught page errors", async () => {
  expect(errors.length === 0, errors.slice(0, 3).join(" | "));
});

await browser.close();
const failed = results.filter((r) => r[0] === "✗");
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
