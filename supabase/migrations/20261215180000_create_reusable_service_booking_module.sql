-- Reusable Ekhaya Hub service-booking foundation.
-- Additive only. Do not apply to the connected production database without explicit approval.

create table if not exists public.service_booking_hours (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  opens_at time not null,
  closes_at time not null,
  slot_interval_minutes smallint not null default 30 check (slot_interval_minutes in (15, 30, 60)),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint service_booking_hours_valid_window check (closes_at > opens_at),
  constraint service_booking_hours_store_weekday_unique unique (store_id, weekday)
);

create table if not exists public.service_booking_blackouts (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  created_at timestamptz not null default now(),
  constraint service_booking_blackouts_valid_window check (ends_at > starts_at)
);

create table if not exists public.service_bookings (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  booking_reference text not null unique,
  brand_code text not null default 'premium_touch' check (brand_code ~ '^[a-z0-9_-]{2,40}$'),
  service_name text not null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'requested' check (status in ('requested', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show')),
  customer_note text,
  owner_note text,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint service_bookings_valid_window check (ends_at > starts_at),
  constraint service_bookings_customer_name check (length(btrim(customer_name)) between 2 and 120),
  constraint service_bookings_customer_email check (customer_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
);

create index if not exists service_bookings_store_start_idx
  on public.service_bookings (store_id, starts_at);
create index if not exists service_bookings_store_status_start_idx
  on public.service_bookings (store_id, status, starts_at);
create index if not exists service_booking_blackouts_store_window_idx
  on public.service_booking_blackouts (store_id, starts_at, ends_at);

alter table public.service_booking_hours enable row level security;
alter table public.service_booking_blackouts enable row level security;
alter table public.service_bookings enable row level security;

drop policy if exists "Store managers manage booking hours" on public.service_booking_hours;
create policy "Store managers manage booking hours"
  on public.service_booking_hours for all to authenticated
  using (private.is_store_manager(store_id))
  with check (private.is_store_manager(store_id));

drop policy if exists "Store managers manage booking blackouts" on public.service_booking_blackouts;
create policy "Store managers manage booking blackouts"
  on public.service_booking_blackouts for all to authenticated
  using (private.is_store_manager(store_id))
  with check (private.is_store_manager(store_id));

drop policy if exists "Store managers read bookings" on public.service_bookings;
create policy "Store managers read bookings"
  on public.service_bookings for select to authenticated
  using (private.is_store_manager(store_id));

drop policy if exists "Store managers update bookings" on public.service_bookings;
create policy "Store managers update bookings"
  on public.service_bookings for update to authenticated
  using (private.is_store_manager(store_id))
  with check (private.is_store_manager(store_id));

grant select, insert, update, delete on public.service_booking_hours to authenticated;
grant select, insert, update, delete on public.service_booking_blackouts to authenticated;
grant select, update on public.service_bookings to authenticated;

create or replace function public.get_public_service_booking_slots(
  p_store_slug text,
  p_service_product_id uuid,
  p_date date
)
returns table (slot_start timestamptz, slot_end timestamptz)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, private
as $$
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
  where s.slug = lower(btrim(p_store_slug))
    and s.status = 'published';

  if v_store_id is null then return; end if;

  if p_date < (now() at time zone v_timezone)::date
     or p_date > (now() at time zone v_timezone)::date + 90 then
    return;
  end if;

  select case
      when coalesce(p.metadata->>'duration_minutes', '') ~ '^[0-9]{1,3}$'
        then (p.metadata->>'duration_minutes')::integer
      else 60
    end
    into v_duration
  from public.products p
  where p.id = p_service_product_id
    and p.store_id = v_store_id
    and p.status = 'published'
    and p.product_type in ('service', 'booking');

  if v_duration is null or v_duration < 15 or v_duration > 480 then return; end if;

  select (p_date + h.opens_at) at time zone v_timezone,
         (p_date + h.closes_at) at time zone v_timezone,
         h.slot_interval_minutes
    into v_opening, v_closing, v_interval
  from public.service_booking_hours h
  where h.store_id = v_store_id
    and h.weekday = extract(dow from p_date)::smallint
    and h.is_active = true;

  if v_opening is null or v_closing is null or v_interval is null then return; end if;

  return query
  with candidates as (
    select generated.slot_start,
           generated.slot_start + make_interval(mins => v_duration) as slot_end
    from generate_series(
      v_opening,
      v_closing - make_interval(mins => v_duration),
      make_interval(mins => v_interval)
    ) as generated(slot_start)
  )
  select c.slot_start, c.slot_end
  from candidates c
  where c.slot_start > now()
    and not exists (
      select 1 from public.service_bookings b
      where b.store_id = v_store_id
        and b.status in ('requested', 'confirmed', 'in_progress')
        and b.starts_at < c.slot_end
        and b.ends_at > c.slot_start
    )
    and not exists (
      select 1 from public.service_booking_blackouts x
      where x.store_id = v_store_id
        and x.starts_at < c.slot_end
        and x.ends_at > c.slot_start
    )
  order by c.slot_start;
end;
$$;

create or replace function public.create_public_service_booking(
  p_store_slug text,
  p_service_product_id uuid,
  p_brand_code text,
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_start_at timestamptz,
  p_customer_note text default null
)
returns table (booking_id uuid, booking_reference text, booking_status text)
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
declare
  v_store_id uuid;
  v_timezone text;
  v_service_name text;
  v_duration integer;
  v_brand_code text;
  v_end_at timestamptz;
  v_booking_id uuid;
  v_reference text;
  v_local_date date;
begin
  if p_customer_name is null or length(btrim(p_customer_name)) not between 2 and 120 then
    raise exception 'Please enter your full name.';
  end if;
  if p_customer_email is null or btrim(p_customer_email) !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Please enter a valid email address.';
  end if;
  if p_start_at is null or p_start_at <= now() or p_start_at > now() + interval '90 days' then
    raise exception 'Please choose an available future appointment.';
  end if;

  select s.id, coalesce(nullif(s.timezone, ''), 'Africa/Johannesburg')
    into v_store_id, v_timezone
  from public.stores s
  where s.slug = lower(btrim(p_store_slug))
    and s.status = 'published';

  if v_store_id is null then raise exception 'This business is not accepting online bookings.'; end if;

  select p.name,
         case
           when coalesce(p.metadata->>'duration_minutes', '') ~ '^[0-9]{1,3}$'
             then (p.metadata->>'duration_minutes')::integer
           else 60
         end,
         coalesce(nullif(p.metadata->>'brand_code', ''), 'premium_touch')
    into v_service_name, v_duration, v_brand_code
  from public.products p
  where p.id = p_service_product_id
    and p.store_id = v_store_id
    and p.status = 'published'
    and p.product_type in ('service', 'booking');

  if v_service_name is null then raise exception 'The selected service is no longer available.'; end if;
  if v_duration < 15 or v_duration > 480 then raise exception 'The service duration is not configured correctly.'; end if;
  if p_brand_code is not null and p_brand_code <> v_brand_code then
    raise exception 'The selected service brand does not match.';
  end if;

  v_local_date := (p_start_at at time zone v_timezone)::date;
  perform pg_advisory_xact_lock(hashtextextended(v_store_id::text || ':' || v_local_date::text, 0));

  if not exists (
    select 1 from public.get_public_service_booking_slots(p_store_slug, p_service_product_id, v_local_date) a
    where a.slot_start = p_start_at
  ) then
    raise exception 'That appointment slot is no longer available. Please choose another time.';
  end if;

  v_end_at := p_start_at + make_interval(mins => v_duration);
  v_reference := 'BK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  insert into public.service_bookings (
    store_id, product_id, booking_reference, brand_code, service_name,
    customer_name, customer_email, customer_phone, starts_at, ends_at, customer_note
  ) values (
    v_store_id, p_service_product_id, v_reference, v_brand_code, v_service_name,
    btrim(p_customer_name), lower(btrim(p_customer_email)), nullif(btrim(p_customer_phone), ''),
    p_start_at, v_end_at, nullif(btrim(p_customer_note), '')
  )
  returning id into v_booking_id;

  return query select v_booking_id, v_reference, 'requested'::text;
end;
$$;

revoke all on function public.get_public_service_booking_slots(text, uuid, date) from public;
revoke all on function public.create_public_service_booking(text, uuid, text, text, text, text, timestamptz, text) from public;
grant execute on function public.get_public_service_booking_slots(text, uuid, date) to anon, authenticated;
grant execute on function public.create_public_service_booking(text, uuid, text, text, text, text, timestamptz, text) to anon, authenticated;

comment on table public.service_bookings is 'Tenant-scoped service appointments shared by Ekhaya Hub service-business workspaces.';
comment on table public.service_booking_hours is 'Merchant-configured weekly appointment availability in the store timezone.';
comment on table public.service_booking_blackouts is 'Merchant-configured unavailable periods for service appointments.';
