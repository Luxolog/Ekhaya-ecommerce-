create extension if not exists pgcrypto;
create schema if not exists auth;
create schema if not exists private;
do $$ begin
  create role anon nologin;
exception when duplicate_object then null; end $$;
do $$ begin
  create role authenticated nologin;
exception when duplicate_object then null; end $$;
do $$ begin
  create role service_role nologin bypassrls;
exception when duplicate_object then null; end $$;
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
create or replace function private.is_store_manager(p_store_id uuid) returns boolean
language sql stable as $$ select false $$;

create table public.stores (
 id uuid primary key, owner_user_id uuid not null, name text not null, slug text not null unique,
 currency char(3) not null default 'ZAR', status text not null default 'published',
 settings jsonb not null default '{}'
);
alter table public.stores enable row level security;
grant select on public.stores to authenticated;
create policy "Public can view published stores" on public.stores
for select to anon, authenticated using (status = 'published');

create table public.store_eft_settings (
 store_id uuid primary key references public.stores(id), enabled boolean not null default false,
 bank_name text not null default '', account_name text not null default '',
 account_number text not null default '', branch_code text not null default '',
 account_type text not null default '', payment_instructions text not null default '',
 updated_at timestamptz not null default now()
);
create table public.store_payment_secrets (
 store_id uuid not null references public.stores(id), provider text not null,
 connection_status text not null default 'pending', primary key(store_id,provider)
);
create table public.orders (
 id uuid primary key, store_id uuid not null references public.stores(id), customer_id uuid,
 order_number bigserial unique, status text not null default 'pending',
 payment_status text not null default 'unpaid', currency char(3) not null default 'ZAR',
 subtotal numeric not null default 0, discount_total numeric not null default 0,
 shipping_total numeric not null default 0, tax_total numeric not null default 0,
 grand_total numeric not null, customer_email text not null default 'test@example.com',
 shipping_address jsonb, billing_address jsonb, customer_note text,
 placed_at timestamptz not null default now(), created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(), courier_name text, tracking_number text,
 tracking_url text, dispatched_at timestamptz, delivered_at timestamptz,
 fulfilment_method text not null default 'delivery', payment_method text,
 fulfilment_details jsonb not null default '{}'
);
create table public.payment_transactions (
 id uuid primary key default gen_random_uuid(), store_id uuid not null references public.stores(id),
 order_id uuid references public.orders(id), provider text not null,
 provider_transaction_id text, amount numeric not null, currency char(3) not null default 'ZAR',
 status text not null, provider_payload jsonb not null default '{}',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.products (
 id uuid primary key, store_id uuid not null references public.stores(id), name text not null,
 inventory_quantity integer not null default 0, track_inventory boolean not null default false,
 allow_backorder boolean not null default false, updated_at timestamptz not null default now()
);
create table public.order_items (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id),
 product_id uuid not null references public.products(id), quantity integer not null,
 product_name text not null default 'Test item', sku text, unit_price numeric not null default 0,
 line_total numeric not null default 0, product_snapshot jsonb not null default '{}'
);
create table public.audit_logs (
 id bigserial primary key, store_id uuid, actor_user_id uuid, action text not null,
 resource_type text not null, resource_id text, metadata jsonb not null default '{}',
 created_at timestamptz not null default now()
);
create table public.store_members (
 id uuid primary key default gen_random_uuid(), store_id uuid not null,
 user_id uuid not null, role text not null, invited_by uuid, joined_at timestamptz not null default now()
);
