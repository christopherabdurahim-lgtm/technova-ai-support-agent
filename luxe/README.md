# LUXÉ — The Art of Fragrance

A premium fragrance storefront for Uzbekistan with a 3D hero. It is built with Next.js 16 (App Router), TypeScript, Tailwind v4, React Three Fiber, GSAP/ScrollTrigger, Framer Motion and Lenis. It can run on Supabase, or with no external services at all.

> **Demo data notice.** Every price, stock level, store branch, promo code and gift-card amount in `src/lib/seed.ts` and `src/lib/regions.ts` is **demo content**. The UI labels it as such ("Demo price", the demo banner, demo boutiques). Before going live, replace it with the retailer's verified catalogue, prices and branches. Fragrance notes come from the brands' publicly listed compositions. Product images are original procedural 3D renders ("Nº XX" plaques, no brand logos) and are captioned "Illustrative 3D render".

## Quick start

```bash
cd luxe
npm install
cp .env.example .env.local   # optional in development
npm run dev                  # http://localhost:3000
```

With no Supabase variables set, the app uses the **file driver**: data is stored in `.data/*.json` and seeded automatically on first run.

| | |
|---|---|
| Admin | `/admin` |
| Dev admin login (non-production only) | `admin@luxe.local` / `luxe-admin-demo` |
| Production admin | set `ADMIN_EMAIL` + `ADMIN_PASSWORD` (file mode) or promote a Supabase user (see `supabase/schema.sql`) |

Roles: `customer` < `manager` (orders, inventory, inquiries, reviews) < `admin` (everything, including deletes, campaigns and stores).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | dev server |
| `npm run build && npm start` | production build / server |
| `npm run lint` | strict TypeScript check |
| `node scripts/e2e.mjs [baseUrl]` | 20-step Playwright smoke test of every flow (storefront, checkout, tracking, finder, reviews, admin CRUD, payment-callback rejection) |
| `npm run render:bottles [filter]` | re-renders product images from the 3D bottle parameters, via the dev-only `/render` route (needs the dev server running) |

## Data: file mode vs Supabase

`src/lib/server/db.ts` selects a driver:

* **File driver** (default): JSON files with serialized, atomic writes. Good for a demo or a single instance.
* **Supabase driver**: used when `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are set. Run `supabase/schema.sql` once. It creates the tables, RLS policies and the `product-images` storage bucket. Auth then uses Supabase Auth, and `profiles.role` holds the role.

## Payments: honest by design

No payment is ever simulated. An order becomes **paid** only through a server-verified provider callback:

* **Click (SHOP API)**: `/api/payments/click/prepare` and `/complete`. MD5 `sign_string` is verified with a constant-time compare, and amounts and order state are checked.
* **Payme (Merchant API, JSON-RPC)**: `/api/payments/payme`. It checks `Basic Paycom:<KEY>` auth and implements all six methods with the official error codes.
* **Uzum Bank**: the architecture placeholder only. It returns `501` until official merchant credentials and docs are available, and is never shown at checkout.

Online methods appear at checkout only when their credentials are set. Without them, customers can choose cash or card on delivery, and staff can mark only those orders paid. Point the provider dashboards to:

```
Click prepare:  https://<site>/api/payments/click/prepare
Click complete: https://<site>/api/payments/click/complete
Payme endpoint: https://<site>/api/payments/payme
```

## Server-side guarantees

* Cart totals are always re-priced on the server (`priceCart`), so tampered prices or unknown SKUs are rejected.
* Stock is reserved when an order is placed and restored when it is cancelled.
* Order tracking requires both the order number and the phone number. Phone numbers are normalised to `+998 XX XXX XX XX`.
* Reviews are moderated before they are published.
* Uploads are sniffed by magic bytes (JPEG/PNG/WebP/AVIF) and capped at 5 MB.
* Endpoints are rate limited, mutating requests get a same-origin check, and cookies are httpOnly and signed.
* Telegram order notifications go out when `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` are set.

## Localisation

The site is available in Russian (default), Uzbek (Latin script) and English: `src/i18n/dictionaries.ts`. Prices are shown in UZS, and the regional delivery fees in `src/lib/regions.ts` are demo values.

## 3D & performance

* `useRenderTier` chooses `none` / `low` / `high`. It drops to a lower tier when WebGL is missing, reduced motion is on, the screen is mobile, the hardware is weak, or the GPU is a software renderer.
* The hero first paints a pre-rendered poster (`/hero-bottle.webp`), which is the LCP and the no-WebGL fallback, then fades in the live canvas. The canvas pauses when it is offscreen.
* The product page has its own 3D viewer (lazy loaded). Catalogue cards use static WebP renders.

## Credits

* Editorial photography in `public/editorial/`: Unsplash (Unsplash License), credited on the page.
* Fonts: Cormorant Garamond and Jost (Google Fonts, OFL).
* Brand names belong to their owners. This project uses no brand logos or artwork.

Market research notes: [`docs/RESEARCH.md`](docs/RESEARCH.md).
