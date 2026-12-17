# NOIRÉ — luxury fashion commerce platform

A complete, production-grade fashion store: cinematic 3D storefront, real catalogue,
bag & checkout, customer accounts and an admin back office — all backed by PostgreSQL.
Every piece of business data (products, prices, stock, branding, currency, tax,
shipping, payment methods) lives in the database and is editable from the admin, so
the same codebase can be re-skinned for another brand without touching components.

| | |
|---|---|
| **Framework** | Next.js 16 (App Router, Server Actions, Turbopack), React 19, TypeScript |
| **Styling / motion** | Tailwind CSS 4, GSAP + ScrollTrigger, Framer Motion, Lenis smooth scroll |
| **3D** | Three.js via React Three Fiber + drei (procedural scenes, no external model files) |
| **Data** | PostgreSQL (any 14+ — local, Supabase, Neon, RDS…) via Drizzle ORM |
| **Auth** | Email + password (bcrypt), signed HTTP-only JWT session cookie, role-based admin |
| **Payments** | Stripe Checkout (card) · Pay on delivery · Bank transfer |
| **Tests** | Playwright end-to-end suite (`npm run test:e2e`), GitHub Actions CI |

---

## 1. Quick start (local)

Requirements: Node.js 20+ and a PostgreSQL database.

```bash
cd noire
cp .env.example .env          # then edit DATABASE_URL, AUTH_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm install
npm run db:setup              # creates tables + seeds the demo catalogue, admin and demo orders
npm run dev                   # http://localhost:3000
```

A local database in one line, if you have Docker:

```bash
docker run -d --name noire-db -e POSTGRES_USER=noire -e POSTGRES_PASSWORD=noire -e POSTGRES_DB=noire -p 5432:5432 postgres:16
```

**Accounts created by the seed**

| Role | Email | Password |
|---|---|---|
| Admin | `ADMIN_EMAIL` from `.env` | `ADMIN_PASSWORD` from `.env` |
| Demo customer | `demo@noire.store` | `NoireDemo!2026` |

The admin lives at **`/admin`**. Change or delete the demo customer before going live.

### Seed options

- `npm run db:seed` — full demo: catalogue, reviews, 12 demo customers and ~96 demo orders (so the dashboards have data).
- `npm run db:seed -- --no-demo` — catalogue, settings and admin only; **no fake customers or orders**. Use this for a real launch.
- The seed refuses to run if the database already contains real (non-demo) orders. `--force` overrides — it wipes catalogue and orders.
- `npm run admin:create -- you@brand.com "Your Name" "a-long-password"` creates or promotes an admin at any time.

---

## 2. What the owner must provide

| What | Where | Required? |
|---|---|---|
| **PostgreSQL URL** | `DATABASE_URL` | Yes. For Supabase use *Project Settings → Database → Connection string → Transaction pooler*. |
| **Session secret** | `AUTH_SECRET` | Yes. ≥ 32 random characters: `openssl rand -base64 48`. Changing it signs everyone out. |
| **Public site URL** | `NEXT_PUBLIC_SITE_URL` | Yes in production (`https://yourbrand.com`): used for SEO, sitemap, Open Graph and payment redirects. |
| **First admin** | `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Yes, for the seed / first login. |
| **Stripe keys** | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Only to accept card payments (see §4). |
| **Image storage** | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` | Only on serverless hosts (see §5). |
| **Extra image hosts** | `EXTRA_IMAGE_HOSTS` | Only if product images come from your own CDN. |

Nothing else is hard-coded: brand name, logo, colours, currency, tax, shipping and contact
details are edited in **Admin → Store settings**.

---

## 3. Features

### Storefront
- **Home** — preloader, full-screen hero with an interactive WebGL scene (silk shader + jewel ring that follows the pointer and the scroll), split-character headline, magnetic CTAs, custom cursor, marquee, pinned horizontal "featured" rail, a 3D scroll-driven lookbook ring, collections, category index with hover previews, editorial sections, new arrivals.
- **Shop** — URL-driven filters (category, collection, colour, size, price range, in stock, on sale), search, 6 sort orders, pagination, dense/comfortable grid; on mobile a bottom-sheet filter panel with drag-to-close.
- **Product page** — gallery with lightbox and swipe, **3D view** (the photo mounted on a rotatable plate with real lighting and contact shadows — drag to rotate), colour & size selection with live stock per variant, low-stock and sold-out states, quantity, wishlist, accordions (details, materials, care, delivery), reviews with rating distribution, related products, JSON-LD.
- **Collections**, **About**, **Contact** (stored in the admin inbox), **Wishlist** (local for guests, synced to the account when signed in), **Search overlay** (⌘K / Ctrl-K).
- **Bag** — animated drawer + full page, persistent (localStorage), quantity limits by stock, free-shipping progress, live re-pricing against the database before checkout.
- **Checkout** — contact, address, delivery method, payment method, order summary; mobile summary toggle and sticky CTA.
- **Accounts** — register, sign in, profile, password change (signs out other sessions), saved address, order history and order detail with status timeline and tracking number.

Graceful degradation: no WebGL / low-power device / `prefers-reduced-motion` → the 3D scenes are replaced by photography and animations are reduced; nothing is left blank.

### Orders, stock and payments — how it really works
- Prices are always **re-computed on the server** from the database; the browser's cart prices are never trusted.
- Placing an order runs in one transaction that **locks and decrements stock** (`stock >= qty` guard), so two shoppers can't buy the last piece twice.
- **Card**: the order is created as *awaiting payment* and the customer is sent to Stripe Checkout. Only Stripe's signed webhook (or a verified session lookup on return) marks it *paid*. If the checkout session expires (30 min) or fails, the order is cancelled and stock is returned automatically.
- **Pay on delivery / Bank transfer**: the order is created as *unpaid*. Staff mark it paid in the admin once the money arrives. The confirmation page shows the bank instructions. **No payment is ever simulated.**
- Without `STRIPE_SECRET_KEY`, card payment is shown as unavailable and cannot be selected.
- Cancelling an order in the admin returns its stock (once — the operation is idempotent).

### Admin (`/admin`, admin role only)
- **Dashboard** — gross sales, orders, average order value (each vs. previous period), orders to fulfil, revenue chart, orders by status, recent orders, top products, low stock.
- **Analytics** — 7/30/90/365-day ranges: revenue over time, sales by category, payment-method split, top products and top customers (each chart has a table view).
- **Orders** — search, status & payment filters, CSV export; detail page with fulfilment status, payment status, tracking number, internal notes and full history.
- **Products** — list/search/filter; create & edit (copy, price & compare-at price, category, collection, status draft/active/archived, featured/new flags, image upload or URL with reordering, colours, sizes, per-variant stock and SKUs). Deleting a product with sales history archives it instead, so past orders stay intact.
- **Inventory** — every variant with inline stock editing, low/out-of-stock filters and totals.
- **Categories & collections** — create, edit, image, feature on homepage, delete.
- **Customers** — lifetime spend, order count, last order; detail with orders, address and wishlist.
- **Messages & reviews** — contact inbox (mark handled, reply by email, delete), newsletter subscribers with CSV export, review moderation (hide/publish).
- **Store settings** — name, tagline, logo text or image, SEO description, announcement bar, the 4 theme colours (live preview), contact & social links, currency, locale, tax rate (inclusive/exclusive), shipping methods (price + free-over threshold) and countries, payment methods and bank-transfer instructions.

### SEO, accessibility, performance
- Per-page metadata, canonical URLs, dynamic Open Graph image, `sitemap.xml`, `robots.txt`, web manifest, JSON-LD (Organization, WebSite + SearchAction, Product with offers & ratings).
- Semantic landmarks, skip link, labelled controls, focus states, keyboard-operable menus/drawers (Esc closes), live regions for cart and form feedback, reduced-motion support.
- `next/image` (AVIF/WebP, responsive sizes), 3D canvases only mount when on screen and pause off-screen, lighter "lite" 3D mode on mobile.
- Security: bcrypt (cost 12), HTTP-only `SameSite=Lax` session cookie with server-side session versioning, rate limiting on sign-in / sign-up / checkout / forms, honeypot on the contact form, role checks inside every admin action and API route, magic-byte validation of uploads, CSV formula-injection protection, security headers.

---

## 4. Payments (Stripe)

1. Create a Stripe account → **Developers → API keys** → copy the *Secret key* into `STRIPE_SECRET_KEY` (use `sk_test_…` until launch).
2. **Developers → Webhooks → Add endpoint**: `https://yourbrand.com/api/webhooks/stripe`, events
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `checkout.session.async_payment_failed`, `checkout.session.expired`.
   Copy the *Signing secret* into `STRIPE_WEBHOOK_SECRET`.
3. Local testing: `stripe listen --forward-to localhost:3000/api/webhooks/stripe` and use the printed `whsec_…`.
4. Make sure **Card** is enabled in Admin → Store settings → Payments.

Refunds are issued in the Stripe dashboard; then set the order's payment status to *Refunded* in the admin.
Another provider can be added by implementing `PaymentProvider` in `src/lib/payments/` (see `stripe.ts`).

---

## 5. Deployment

**Vercel / any Node host**
1. Create a Postgres database (Supabase, Neon…) and set the environment variables from §2.
2. Run migrations and the seed once from your machine against that database:
   `DATABASE_URL=… npm run db:migrate && DATABASE_URL=… npm run db:seed -- --no-demo`
3. Deploy (`npm run build && npm start`, or connect the repo to Vercel with root directory `noire`).
4. Serverless hosts have no persistent disk → configure Supabase Storage for admin image uploads (`SUPABASE_*` variables, public bucket).

**VPS / Docker**: `npm ci && npm run build && npm start` behind a reverse proxy with TLS. Uploads go to `./storage/uploads` (or `UPLOAD_DIR`) — keep that directory on a persistent volume and back it up together with the database.

Schema changes: edit `src/db/schema.ts`, run `npm run db:generate`, commit the new file in `drizzle/`, then `npm run db:migrate` on deploy.

---

## 6. Re-branding for another business

1. Admin → **Store settings**: name, logo, colours, contact, currency, tax, shipping, payments.
2. Admin → **Categories & collections** and **Products**: replace the catalogue (or seed with `--no-demo` and start empty).
3. Defaults for a fresh database live in `src/config/store.defaults.ts`; the demo catalogue in `scripts/seed-data.ts`.
4. Copy on the editorial sections (hero lines, manifesto, about page) is in `src/components/home/*` and `src/app/(store)/about/page.tsx`.
5. Fonts are set in `src/app/layout.tsx` (`next/font`), design tokens in `src/app/globals.css`.

Supported currencies are listed in `src/config/currencies.ts` (all two-decimal currencies). Changing the currency does not convert existing prices.

**Photography**: the demo images are from [Unsplash](https://unsplash.com/license) (free for commercial use) and stored locally in `public/images`. Replace them with your own campaign photography before launch.

---

## 7. Testing

```bash
npm run typecheck
npm run build && npm start          # in one terminal
npm run test:e2e                    # in another (BASE_URL=http://localhost:3000 by default)
```

The e2e suite (Playwright, `tests/e2e.mjs`) exercises the real stack against a seeded **development** database:
every internal link, SEO endpoints, search, shop filters & sorting, add/update/remove in the bag, persistence,
guest checkout with stock reservation, order privacy, card disabled without a provider, wishlist, newsletter,
contact form, registration/login/logout, customer reviews, access control, admin order fulfilment and
cancellation (stock returned), product create/edit/delete, inline inventory edits, settings propagating to the
storefront, admin API protection, and a mobile pass (menu, filter sheet, add to bag, no horizontal overflow).
It cleans up the records it creates. First run: `npx playwright install chromium`.

CI (`.github/workflows/noire.yml`) runs type-check, migrations + seed against a Postgres service, the production build and the full e2e suite on every change under `noire/`.

---

## 8. Project structure

```
noire/
├─ drizzle/                 SQL migrations
├─ public/images/           product & editorial photography
├─ scripts/                 migrate, seed (+ seed-data), create-admin
├─ src/
│  ├─ app/(store)/          storefront routes (home, shop, product, collections, cart, checkout, account…)
│  ├─ app/admin/            back office
│  ├─ app/api/              search, products, Stripe webhook, admin upload & CSV exports
│  ├─ actions/              server actions (cart, checkout, auth, engagement, admin/*)
│  ├─ components/           UI: layout, home, product, shop, checkout, account, admin, three (3D), motion
│  ├─ config/               store defaults, currencies, allowed image hosts
│  ├─ db/                   Drizzle schema & client
│  ├─ lib/                  catalogue queries, orders engine, pricing, auth, payments, analytics, storage
│  ├─ stores/               client state (bag, wishlist, UI) with Zustand
│  └─ proxy.ts              route guard for /account and /admin
└─ tests/e2e.mjs            end-to-end suite
```
