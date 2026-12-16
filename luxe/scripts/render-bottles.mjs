// Renders every product's procedural bottle to /public/products/<slug>-<n>.webp
// and the hero fallback to /public/hero-fallback.webp.
// Usage: npm run dev (in another shell) → npm run render:bottles [baseUrl]
import { createRequire } from "module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { writeFileSync, readFileSync, mkdirSync } from "fs";
import path from "path";

const base = process.argv[2] || "http://localhost:3000";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const seed = readFileSync(path.join(root, "src/lib/seed.ts"), "utf8");
const slugs = [...seed.matchAll(/\{ slug: "([^"]+)"/g)].map((m) => m[1]);
mkdirSync(path.join(root, "public/products"), { recursive: true });

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 800, height: 1000 } });
async function shot(url, out) {
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForFunction(() => typeof window.__renderShot === "function", null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  const data = await page.evaluate(() => window.__renderShot());
  writeFileSync(out, Buffer.from(data.split(",")[1], "base64"));
  console.log("✓", path.relative(root, out));
}
const only = process.argv[3];
for (const slug of slugs) {
  if (only && !slug.includes(only)) continue;
  for (let a = 0; a < 3; a++) await shot(`${base}/render?slug=${slug}&angle=${a}`, path.join(root, `public/products/${slug}-${a}.webp`));
}
if (!only) await shot(`${base}/render?hero=1&angle=0`, path.join(root, "public/hero-bottle.webp"));
await browser.close();
