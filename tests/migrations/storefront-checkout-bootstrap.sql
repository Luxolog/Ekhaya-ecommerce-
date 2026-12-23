-- Supabase role names referenced by production migrations.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin bypassrls;
  end if;
end $$;

create schema if not exists private;
create table public.stores (
 id uuid primary key default gen_random_uuid(),
 slug text unique not null,
 status text not null,
 currency char(3) not null default 'ZAR',
 storefront_theme_id text,
 settings jsonb not null default '{}'::jsonb
);
create table public.customers (
 id uuid primary key default gen_random_uuid(),
 store_id uuid not null references public.stores(id),
 email text not null,
 first_name text,
 last_name text,
 phone text,
 updated_at timestamptz default now(),
 unique(store_id,email)
);
create table public.products (
 id uuid primary key default gen_random_uuid(),
 store_id uuid not null references public.stores(id),
 status text not null,
 name text not null,
 slug text,
 sku text,
 product_type text,
 category text,
 price numeric(12,2) not null,
 track_inventory boolean not null default false,
 inventory_quantity integer not null default 0,
 allow_backorder boolean not null default false,
 updated_at timestamptz default now()
);
create table public.orders (
 id uuid primary key default gen_random_uuid(),
 store_id uuid not null references public.stores(id),
 customer_id uuid references public.customers(id),
 order_number bigint generated always as identity,
 status text not null,
 payment_status text not null,
 currency char(3) not null,
 subtotal numeric(12,2) not null,
 discount_total numeric(12,2) not null,
 shipping_total numeric(12,2) not null,
 tax_total numeric(12,2) not null,
 grand_total numeric(12,2) not null,
 customer_email text not null,
 customer_note text,
 shipping_address jsonb,
 updated_at timestamptz default now()
);
create table public.payment_transactions (
 id uuid primary key default gen_random_uuid(),
 store_id uuid not null references public.stores(id),
 order_id uuid references public.orders(id),
 provider text not null,
 amount numeric(12,2) not null,
 currency char(3) not null,
 status text not null,
 provider_payload jsonb not null default '{}'::jsonb,
 created_at timestamptz default now(),
 updated_at timestamptz default now()
);
create table public.order_items (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders(id) on delete cascade,
 product_id uuid references public.products(id) on delete set null,
 product_name text not null,
 sku text,
 quantity integer not null,
 unit_price numeric(12,2) not null,
 line_total numeric(12,2) not null,
 product_snapshot jsonb not null default '{}'::jsonb
);
