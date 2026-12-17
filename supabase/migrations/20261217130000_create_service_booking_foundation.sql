-- Ekhaya Hub service booking foundation (M1)
-- Adds the actual booking data model to the existing commerce schema.
-- Safe to apply only after review in a disposable Supabase database; not production-approved.

create table if not exists public.service_booking_hours (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  opens_at time not null,
  closes_at time not null,
  slot_interval_minutes integer not null default 30 check (slot_interval_minutes between 5 and 240),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (closes_at > opens_at),
  unique(store_id, weekday)
);

create table if not exists public.service_booking_blackouts (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table if not exists public.service_bookings (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete restrict,
  service_product_id uuid not null references public.products(id) on delete restrict,
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  customer_address text not null,
  customer_address_private jsonb not null default '{}'::jsonb,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'requested'
    check (status in ('requested','confirmed','in_progress','completed','cancelled','declined')),
  travel_required boolean not null default false,
  travel_drive_minutes integer check (travel_drive_minutes is null or travel_drive_minutes between 0 and 600),
  travel_buffer_minutes integer not null default 15 check (travel_buffer_minutes between 0 and 120),
  travel_estimate_provider text,
  travel_estimate_reference text,
  travel_estimated_at timestamptz,
  customer_note text,
  merchant_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (not travel_required or travel_drive_minutes is not null)
);

create index if not exists service_bookings_store_time_idx
  on public.service_bookings(store_id, starts_at, ends_at)
  where status in ('requested','confirmed','in_progress');
create index if not exists service_bookings_customer_email_idx
  on public.service_bookings(store_id, lower(customer_email));
create index if not exists service_booking_blackouts_store_time_idx
  on public.service_booking_blackouts(store_id, starts_at, ends_at);

alter table public.service_booking_hours enable row level security;
alter table public.service_booking_blackouts enable row level security;
alter table public.service_bookings enable row level security;

drop policy if exists "Managers can manage booking hours" on public.service_booking_hours;
create policy "Managers can manage booking hours"
  on public.service_booking_hours for all to authenticated
  using (public.is_store_manager(store_id))
  with check (public.is_store_manager(store_id));

drop policy if exists "Managers can manage booking blackouts" on public.service_booking_blackouts;
create policy "Managers can manage booking blackouts"
  on public.service_booking_blackouts for all to authenticated
  using (public.is_store_manager(store_id))
  with check (public.is_store_manager(store_id));

drop policy if exists "Store members can read bookings" on public.service_bookings;
create policy "Store members can read bookings"
  on public.service_bookings for select to authenticated
  using (public.is_store_member(store_id));

drop policy if exists "Store managers can update bookings" on public.service_bookings;
create policy "Store managers can update bookings"
  on public.service_bookings for update to authenticated
  using (public.is_store_manager(store_id))
  with check (public.is_store_manager(store_id));

grant select, insert, update, delete on public.service_booking_hours to authenticated;
grant select, insert, update, delete on public.service_booking_blackouts to authenticated;
grant select, update on public.service_bookings to authenticated;
revoke insert, delete on public.service_bookings from anon, authenticated;

create or replace function public.get_public_service_booking_slots(
  p_store_slug text,
  p_service_product_id uuid,
  p_date date
)
returns table(slot_start timestamptz, slot_end timestamptz)
language plpgsql
stable
security definer
set search_path to 'pg_catalog', 'public'
as $function$
declare
  v_store_id uuid;
  v_timezone text;
  v_duration integer;
  v_opening timestamptz;
  v_closing timestamptz;
  v_interval integer;
begin
  if p_date is null then return; end if;

  select s.id, coalesce(nullif(s.timezone, ''), 'Africa/Johannesburg')
    into v_store_id, v_timezone
  from public.stores s
  where s.slug = lower(btrim(p_store_slug)) and s.status = 'published';

  if v_store_id is null then return; end if;
  if p_date < (now() at time zone v_timezone)::date
     or p_date > (now() at time zone v_timezone)::date + 90 then return; end if;

  select case when coalesce(p.metadata->>'duration_minutes', '') ~ '^[0-9]{1,3}$'
         then (p.metadata->>'duration_minutes')::integer else 60 end
    into v_duration
  from public.products p
  where p.id = p_service_product_id and p.store_id = v_store_id
    and p.status = 'published' and p.product_type in ('service','booking');

  if v_duration is null or v_duration < 15 or v_duration > 480 then return; end if;

  select (p_date + h.opens_at) at time zone v_timezone,
         (p_date + h.closes_at) at time zone v_timezone,
         h.slot_interval_minutes
    into v_opening, v_closing, v_interval
  from public.service_booking_hours h
  where h.store_id = v_store_id
    and h.weekday = extract(dow from p_date)::smallint
    and h.is_active;

  if v_opening is null or v_closing is null or v_interval is null then return; end if;

  return query
  with candidates as (
    select g.slot_start,
           g.slot_start + make_interval(mins => v_duration) as slot_end
    from generate_series(v_opening, v_closing - make_interval(mins => v_duration),
                        make_interval(mins => v_interval)) g(slot_start)
  )
  select c.slot_start, c.slot_end
  from candidates c
  where c.slot_start > now()
    and not exists (
      select 1 from public.service_bookings b
      where b.store_id = v_store_id
        and b.status in ('requested','confirmed','in_progress')
        and (b.starts_at - make_interval(mins =>
          case when b.travel_required
            then coalesce(b.travel_drive_minutes,0) + b.travel_buffer_minutes
            else 0 end)) < c.slot_end
        and b.ends_at > c.slot_start
    )
    and not exists (
      select 1 from public.service_booking_blackouts x
      where x.store_id = v_store_id
        and x.starts_at < c.slot_end and x.ends_at > c.slot_start
    )
  order by c.slot_start;
end;
$function$;

revoke all on function public.get_public_service_booking_slots(text,uuid,date) from public;
grant execute on function public.get_public_service_booking_slots(text,uuid,date) to anon, authenticated;

comment on table public.service_bookings is
  'Service appointments. Customer address and trusted travel estimate fields are private; public availability returns time slots only.';
