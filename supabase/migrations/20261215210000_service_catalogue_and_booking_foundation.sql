-- Shared service and booking foundation for all service-led Hub industries.
create table if not exists public.store_services (
 id uuid primary key default gen_random_uuid(), store_id uuid not null references public.stores(id) on delete cascade,
 name text not null check(length(trim(name)) between 2 and 140), slug text not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 category text, description text, price numeric(12,2) not null default 0 check(price>=0),
 duration_minutes integer not null default 60 check(duration_minutes between 5 and 1440),
 booking_mode text not null default 'appointment' check(booking_mode in ('appointment','request','quote')),
 service_location text not null default 'customer_choice' check(service_location in ('at_business','at_customer','remote','customer_choice')),
 is_active boolean not null default true, requires_address boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(store_id,slug)
);
create index if not exists store_services_store_active_idx on public.store_services(store_id,is_active);
create table if not exists public.service_bookings (
 id uuid primary key default gen_random_uuid(), store_id uuid not null references public.stores(id) on delete cascade,
 service_id uuid not null references public.store_services(id) on delete restrict,
 booking_reference text not null unique default ('BK-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
 customer_name text not null check(length(trim(customer_name)) between 2 and 140), customer_email text,
 customer_phone text not null check(length(trim(customer_phone)) between 5 and 40),
 requested_start timestamptz not null, requested_end timestamptz not null, service_address text, customer_notes text,
 status text not null default 'requested' check(status in ('requested','confirmed','in_progress','completed','cancelled','declined')),
 quoted_price numeric(12,2) check(quoted_price is null or quoted_price>=0), merchant_notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 constraint service_booking_time_valid check(requested_end>requested_start),
 constraint service_booking_future check(requested_start>created_at-interval '5 minutes')
);
create index if not exists service_bookings_store_date_idx on public.service_bookings(store_id,requested_start desc);
create index if not exists service_bookings_status_idx on public.service_bookings(store_id,status,requested_start);
alter table public.store_services enable row level security;
alter table public.service_bookings enable row level security;
drop policy if exists "Public can view active services for published stores" on public.store_services;
create policy "Public can view active services for published stores" on public.store_services for select to anon,authenticated
using(is_active and exists(select 1 from public.stores s where s.id=store_id and s.status='published'));
drop policy if exists "Store members manage services" on public.store_services;
create policy "Store members manage services" on public.store_services for all to authenticated
using(exists(select 1 from public.store_members sm where sm.store_id=store_services.store_id and sm.user_id=auth.uid() and sm.role in ('owner','admin','manager')))
with check(exists(select 1 from public.store_members sm where sm.store_id=store_services.store_id and sm.user_id=auth.uid() and sm.role in ('owner','admin','manager')));
drop policy if exists "Public can request service bookings" on public.service_bookings;
create policy "Public can request service bookings" on public.service_bookings for insert to anon,authenticated
with check(status='requested' and quoted_price is null and merchant_notes is null and exists(
 select 1 from public.stores s join public.store_services sv on sv.store_id=s.id
 where s.id=store_id and s.status='published' and sv.id=service_id and sv.is_active));
drop policy if exists "Store members view bookings" on public.service_bookings;
create policy "Store members view bookings" on public.service_bookings for select to authenticated
using(exists(select 1 from public.store_members sm where sm.store_id=service_bookings.store_id and sm.user_id=auth.uid() and sm.role in ('owner','admin','manager','staff')));
drop policy if exists "Store managers update bookings" on public.service_bookings;
create policy "Store managers update bookings" on public.service_bookings for update to authenticated
using(exists(select 1 from public.store_members sm where sm.store_id=service_bookings.store_id and sm.user_id=auth.uid() and sm.role in ('owner','admin','manager')))
with check(exists(select 1 from public.store_members sm where sm.store_id=service_bookings.store_id and sm.user_id=auth.uid() and sm.role in ('owner','admin','manager')));
grant select on public.store_services to anon,authenticated;
grant insert,update,delete on public.store_services to authenticated;
grant insert on public.service_bookings to anon,authenticated;
grant select,update on public.service_bookings to authenticated;
