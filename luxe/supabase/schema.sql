-- LUXÉ — Supabase / PostgreSQL schema
-- Run in the Supabase SQL editor, then set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
-- and SUPABASE_SERVICE_ROLE_KEY. The app seeds empty catalogue tables on first read.
--
-- Each collection stores its document in `data jsonb`; frequently queried fields are exposed as
-- generated, indexed columns so they can be used in SQL, RLS policies and reporting.

create table if not exists public.products (
  id text primary key,
  data jsonb not null,
  slug text generated always as (data->>'slug') stored unique,
  brand_id text generated always as (data->>'brandId') stored,
  gender text generated always as (data->>'gender') stored,
  segment text generated always as (data->>'segment') stored,
  active boolean generated always as ((data->>'active')::boolean) stored,
  updated_at timestamptz not null default now()
);
create index if not exists products_brand_idx on public.products (brand_id);
create index if not exists products_active_idx on public.products (active);

create table if not exists public.brands (id text primary key, data jsonb not null, slug text generated always as (data->>'slug') stored unique);
create table if not exists public.categories (id text primary key, data jsonb not null);
create table if not exists public.stores (id text primary key, data jsonb not null);
create table if not exists public.campaigns (
  id text primary key, data jsonb not null,
  code text generated always as (upper(data->>'code')) stored unique
);
create table if not exists public.orders (
  id text primary key,
  data jsonb not null,
  number text generated always as (data->>'number') stored unique,
  user_id uuid generated always as (nullif(data->>'userId', '')::uuid) stored,
  status text generated always as (data->>'status') stored,
  payment_status text generated always as (data->>'paymentStatus') stored,
  total bigint generated always as ((data->>'total')::bigint) stored,
  created_at timestamptz generated always as ((data->>'createdAt')::timestamptz) stored
);
create index if not exists orders_user_idx on public.orders (user_id);
create index if not exists orders_status_idx on public.orders (status);
create table if not exists public.inquiries (id text primary key, data jsonb not null);
create table if not exists public.reviews (
  id text primary key, data jsonb not null,
  product_id text generated always as (data->>'productId') stored,
  approved boolean generated always as ((data->>'approved')::boolean) stored
);
create table if not exists public.subscribers (id text primary key, data jsonb not null);
-- `users` is used only in local file mode; Supabase mode uses auth.users + profiles.
create table if not exists public.users (id text primary key, data jsonb not null);

-- Profiles & roles (customer | manager | admin)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'manager', 'admin')),
  created_at timestamptz not null default now()
);

-- ───────────── Row Level Security ─────────────
-- The Next.js server uses the service-role key (bypasses RLS) and enforces roles itself.
-- These policies protect direct access with the public anon key.
alter table public.products enable row level security;
alter table public.brands enable row level security;
alter table public.categories enable row level security;
alter table public.stores enable row level security;
alter table public.campaigns enable row level security;
alter table public.orders enable row level security;
alter table public.inquiries enable row level security;
alter table public.reviews enable row level security;
alter table public.subscribers enable row level security;
alter table public.users enable row level security;
alter table public.profiles enable row level security;

create policy "public read active products" on public.products for select using (active);
create policy "public read brands" on public.brands for select using (true);
create policy "public read categories" on public.categories for select using (true);
create policy "public read stores" on public.stores for select using (true);
create policy "public read approved reviews" on public.reviews for select using (approved);
create policy "customers read own orders" on public.orders for select using (auth.uid() = user_id);
create policy "read own profile" on public.profiles for select using (auth.uid() = id);
-- No insert/update/delete policies: all writes go through the server (service role).

-- Storage bucket for product images (public read).
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true) on conflict do nothing;

-- Promote your first administrator after they sign up:
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');
