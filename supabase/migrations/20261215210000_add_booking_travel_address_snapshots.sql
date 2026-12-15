-- Additive travel details for service bookings.
-- The origin is snapshotted per booking so later merchant address changes never rewrite confirmations.
-- Apply only to an approved test database after review; do not apply to production without approval.

alter table public.service_bookings
  add column if not exists customer_address text,
  add column if not exists travel_origin_address text,
  add column if not exists travel_distance_km numeric(8,2),
  add column if not exists travel_drive_minutes integer,
  add column if not exists travel_buffer_minutes integer not null default 15,
  add column if not exists travel_required boolean not null default false;

alter table public.service_bookings
  drop constraint if exists service_bookings_travel_distance_nonnegative,
  add constraint service_bookings_travel_distance_nonnegative
    check (travel_distance_km is null or travel_distance_km >= 0),
  drop constraint if exists service_bookings_travel_minutes_nonnegative,
  add constraint service_bookings_travel_minutes_nonnegative
    check (travel_drive_minutes is null or travel_drive_minutes >= 0),
  drop constraint if exists service_bookings_travel_buffer_fixed,
  add constraint service_bookings_travel_buffer_fixed
    check (travel_buffer_minutes = 15);

comment on column public.service_bookings.travel_origin_address is
  'Snapshot of the merchant office/business origin used for this booking; future settings changes do not alter it.';
comment on column public.service_bookings.travel_buffer_minutes is
  'Fixed additional allowance added to route provider drive-time estimate; not live traffic.';
