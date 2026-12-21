CREATE EXTENSION IF NOT EXISTS pgcrypto;
DO $$ BEGIN CREATE ROLE anon NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE ROLE authenticated NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE SCHEMA IF NOT EXISTS private;
CREATE TABLE public.stores(
 id uuid primary key default gen_random_uuid(), slug text unique not null,
 status text not null default 'published', currency text not null default 'ZAR',
 settings jsonb not null default '{}'::jsonb
);
CREATE TABLE public.products(
 id uuid primary key default gen_random_uuid(), store_id uuid not null references public.stores(id),
 name text not null, slug text not null, sku text, product_type text, category text,
 status text not null default 'published', price numeric not null,
 track_inventory boolean not null default false, allow_backorder boolean not null default false,
 inventory_quantity integer not null default 0
);
CREATE TABLE public.customers(
 id uuid primary key default gen_random_uuid(), store_id uuid not null references public.stores(id),
 email text not null, first_name text, last_name text, phone text, updated_at timestamptz not null default now()
);
CREATE TABLE public.orders(
 id uuid primary key default gen_random_uuid(), order_number bigint generated always as identity,
 store_id uuid not null references public.stores(id), customer_id uuid not null references public.customers(id),
 status text not null, payment_status text not null, currency text not null, subtotal numeric not null,
 discount_total numeric not null, shipping_total numeric not null, tax_total numeric not null,
 grand_total numeric not null, customer_email text not null, customer_note text,
 shipping_address jsonb not null default '{}'::jsonb
);
CREATE TABLE public.order_items(
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id),
 product_id uuid not null references public.products(id), product_name text not null, sku text,
 quantity integer not null, unit_price numeric not null, line_total numeric not null,
 product_snapshot jsonb not null default '{}'::jsonb
);
