-- Reusable operating hours and staff assignment for service-led merchants.
create table if not exists public.store_service_staff (
 id uuid primary key default gen_random_uuid(), store_id uuid not null references public.stores(id) on delete cascade,
 display_name text not null check(length(trim(display_name)) between 2 and 120), email text, phone text,
 is_active boolean not null default true, created_at timestamptz not null default now(), unique(store_id,id)
);
create table if not exists public.store_service_hours (
 id uuid primary key default gen_random_uuid(), store_id uuid not null references public.stores(id) on delete cascade,
 weekday smallint not null check(weekday between 0 and 6), opens_at time not null, closes_at time not null,
 is_closed boolean not null default false, created_at timestamptz not null default now(),
 constraint service_hours_range check(is_closed or closes_at>opens_at), unique(store_id,weekday)
);
alter table public.service_bookings add column if not exists assigned_staff_id uuid;
alter table public.service_bookings add column if not exists cancellation_reason text;
alter table public.service_bookings add column if not exists confirmed_at timestamptz;
alter table public.service_bookings add column if not exists completed_at timestamptz;
do $$ begin
 if not exists(select 1 from pg_constraint where conname='service_bookings_staff_fk') then
  alter table public.service_bookings add constraint service_bookings_staff_fk foreign key(store_id,assigned_staff_id) references public.store_service_staff(store_id,id);
 end if;
end $$;
alter table public.store_service_staff enable row level security;
alter table public.store_service_hours enable row level security;
drop policy if exists "Store members manage service staff" on public.store_service_staff;
create policy "Store members manage service staff" on public.store_service_staff for all to authenticated
using(exists(select 1 from public.store_members sm where sm.store_id=store_service_staff.store_id and sm.user_id=auth.uid() and sm.role in ('owner','admin','manager')))
with check(exists(select 1 from public.store_members sm where sm.store_id=store_service_staff.store_id and sm.user_id=auth.uid() and sm.role in ('owner','admin','manager')));
drop policy if exists "Store members manage service hours" on public.store_service_hours;
create policy "Store members manage service hours" on public.store_service_hours for all to authenticated
using(exists(select 1 from public.store_members sm where sm.store_id=store_service_hours.store_id and sm.user_id=auth.uid() and sm.role in ('owner','admin','manager')))
with check(exists(select 1 from public.store_members sm where sm.store_id=store_service_hours.store_id and sm.user_id=auth.uid() and sm.role in ('owner','admin','manager')));
grant select,insert,update,delete on public.store_service_staff,public.store_service_hours to authenticated;
