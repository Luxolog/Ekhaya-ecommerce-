create extension if not exists pgcrypto;
create schema if not exists auth;
create schema if not exists private;
do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
do $$ begin create role service_role nologin bypassrls; exception when duplicate_object then null; end $$;
create table auth.users(id uuid primary key);
create or replace function auth.uid() returns uuid language sql stable as $$
 select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
$$;
create table public.plans(
 code text primary key,name text not null,monthly_price_zar numeric(12,2) not null default 0,
 max_stores integer not null default 1,max_products integer not null default 5,
 max_product_images integer not null default 3,max_digital_products integer not null default 0,
 max_bookings integer not null default 0,max_team_members integer not null default 1,
 custom_domain boolean not null default false,professional_email boolean not null default false,
 customer_accounts boolean not null default false,advanced_analytics boolean not null default false,
 advanced_marketing boolean not null default false,notifications jsonb not null default '{}',
 is_active boolean not null default true,updated_at timestamptz not null default now()
);
create table public.store_subscriptions(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id),
 plan_code text not null references public.plans(code),status text not null default 'active',
 created_at timestamptz not null default now()
);
create table public.stores(
 id uuid primary key default gen_random_uuid(),owner_user_id uuid not null references auth.users(id),
 name text not null,slug text not null unique,currency char(3) not null default 'ZAR',
 status text not null default 'published',settings jsonb not null default '{}',
 description text,logo_url text,favicon_url text,country_code text,
 storefront_theme_id text,storefront_appearance jsonb not null default '{}',
 site_type text,website_content jsonb not null default '{}',industry text,
 public_contact_email text,public_contact_phone text,public_whatsapp text,public_business_address text,
 collection_address text,collection_instructions text
);
create table public.store_members(
 id uuid primary key default gen_random_uuid(),store_id uuid not null references public.stores(id),
 user_id uuid not null references auth.users(id),role text not null,invited_by uuid,
 joined_at timestamptz not null default now()
);
create or replace function private.is_store_manager(p_store_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.stores s where s.id=p_store_id and s.owner_user_id=auth.uid())
 or exists(select 1 from public.store_members m where m.store_id=p_store_id and m.user_id=auth.uid() and m.role in ('owner','admin','manager'))
$$;
create table public.products(
 id uuid primary key default gen_random_uuid(),store_id uuid not null references public.stores(id),
 name text not null,slug text not null default 'item',sku text,category text,
 product_type text not null default 'physical',status text not null default 'published',
 price numeric(12,2) not null default 0,inventory_quantity integer not null default 0,
 track_inventory boolean not null default false,allow_backorder boolean not null default false,
 updated_at timestamptz not null default now()
);
create table public.product_images(
 id uuid primary key default gen_random_uuid(),store_id uuid not null references public.stores(id),
 product_id uuid not null references public.products(id),image_url text
);
create table public.customers(
 id uuid primary key default gen_random_uuid(),store_id uuid not null references public.stores(id),
 email text not null,first_name text,last_name text,phone text,updated_at timestamptz not null default now(),
 unique(store_id,email)
);
create table public.orders(
 id uuid primary key default gen_random_uuid(),store_id uuid not null references public.stores(id),
 customer_id uuid,order_number bigserial unique,status text not null default 'pending',
 payment_status text not null default 'unpaid',currency char(3) not null default 'ZAR',
 subtotal numeric(12,2) not null default 0,discount_total numeric(12,2) not null default 0,
 shipping_total numeric(12,2) not null default 0,tax_total numeric(12,2) not null default 0,
 grand_total numeric(12,2) not null default 0,customer_email text not null default 'test@example.com',
 shipping_address jsonb,billing_address jsonb,customer_note text,
 placed_at timestamptz not null default now(),created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),courier_name text,tracking_number text,
 tracking_url text,dispatched_at timestamptz,delivered_at timestamptz,
 fulfilment_method text not null default 'delivery',payment_method text,
 fulfilment_details jsonb not null default '{}'
);
create table public.order_items(
 id uuid primary key default gen_random_uuid(),order_id uuid not null references public.orders(id),
 product_id uuid not null references public.products(id),quantity integer not null,
 product_name text not null default 'Test item',sku text,unit_price numeric(12,2) not null default 0,
 line_total numeric(12,2) not null default 0,product_snapshot jsonb not null default '{}'
);
create table public.payment_transactions(
 id uuid primary key default gen_random_uuid(),store_id uuid not null references public.stores(id),
 order_id uuid references public.orders(id),provider text not null,provider_transaction_id text,
 amount numeric(12,2) not null,currency char(3) not null default 'ZAR',status text not null,
 provider_payload jsonb not null default '{}',created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.store_payment_secrets(
 store_id uuid not null references public.stores(id),provider text not null,
 credentials_ciphertext text,credentials_iv text,credentials_auth_tag text,
 environment text not null default 'live',connection_status text not null default 'pending',
 primary key(store_id,provider)
);
create table public.audit_logs(
 id bigserial primary key,store_id uuid,actor_user_id uuid,action text not null,
 resource_type text not null,resource_id text,metadata jsonb not null default '{}',
 created_at timestamptz not null default now()
);


-- Notification queue base schema required by the dispatch lease recovery migration.
create table public.notification_queue (
 id uuid primary key default gen_random_uuid(),
 store_id uuid,
 recipient text not null,
 channel text not null default 'email',
 template_key text not null,
 payload jsonb not null default '{}',
 status text not null default 'queued',
 scheduled_for timestamptz not null default now(),
 attempts integer not null default 0,
 last_error text,
 sent_at timestamptz,
 created_at timestamptz not null default now()
);
