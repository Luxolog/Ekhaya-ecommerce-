-- Booking M6: merchant-side schedule and blackout management foundation.
-- Uses existing store manager helper and must be reviewed against deployed auth schema before applying.
create table if not exists public.service_booking_settings (
  store_id uuid primary key references public.stores(id) on delete cascade,
  travel_required boolean not null default false,
  travel_origin text,
  travel_buffer_minutes integer not null default 15 check (travel_buffer_minutes between 0 and 120),
  updated_at timestamptz not null default now(),
  check (not travel_required or length(btrim(coalesce(travel_origin,''))) >= 8)
);

alter table public.service_booking_settings enable row level security;
drop policy if exists "Managers can manage booking settings" on public.service_booking_settings;
create policy "Managers can manage booking settings"
  on public.service_booking_settings for all to authenticated
  using (public.is_store_manager(store_id))
  with check (public.is_store_manager(store_id));
grant select, insert, update, delete on public.service_booking_settings to authenticated;

-- Merchant-only booking listing view. Keep customer PII restricted by table RLS;
-- authenticated store members are already granted SELECT by the foundation migration.
create index if not exists service_bookings_store_status_time_idx
  on public.service_bookings(store_id, status, starts_at);

comment on table public.service_booking_settings is
  'Store-level booking configuration; route origin and travel policy are merchant-managed and not public storefront fields.';
