-- Public, read-only appointment slot lookup for published storefronts.
-- Slots are calculated in each store's configured IANA timezone.
create or replace function public.get_public_service_available_slots(
 p_store_id uuid, p_service_id uuid, p_date date
)
returns table(slot_start timestamptz, slot_end timestamptz)
language sql
stable
security definer
set search_path=''
as $$
 with store_context as (
  select s.id, coalesce(nullif(s.timezone,''),'Africa/Johannesburg') as tz
  from public.stores s
  where s.id=p_store_id and s.status='published'
 ),
 service_context as (
  select sv.id, sv.duration_minutes, sc.tz
  from public.store_services sv join store_context sc on sc.id=sv.store_id
  where sv.id=p_service_id and sv.store_id=p_store_id and sv.is_active
 ),
 day_hours as (
  select h.opens_at,h.closes_at,h.is_closed,sc.tz,svc.duration_minutes
  from store_context sc
  join service_context svc on svc.tz=sc.tz
  join public.store_service_hours h on h.store_id=sc.id
    and h.weekday=extract(dow from p_date)::smallint
 ),
 candidates as (
  select (p_date::timestamp + gs.local_start)::timestamp at time zone h.tz as starts_at,
         ((p_date::timestamp + gs.local_start) + make_interval(mins=>h.duration_minutes)) at time zone h.tz as ends_at,
         h.closes_at
  from day_hours h
  cross join lateral generate_series(
    h.opens_at::interval,
    (h.closes_at - make_interval(mins=>h.duration_minutes))::interval,
    interval '30 minutes'
  ) as gs(local_start)
  where not h.is_closed
 )
 select c.starts_at,c.ends_at
 from candidates c
 where c.starts_at > now()
   and (c.ends_at at time zone (select tz from store_context))::time <= c.closes_at
   and not exists (
    select 1 from public.service_bookings b
    where b.store_id=p_store_id and b.service_id=p_service_id
      and b.status not in ('cancelled','declined')
      and tstzrange(b.requested_start,b.requested_end,'[)') && tstzrange(c.starts_at,c.ends_at,'[)')
   )
 order by c.starts_at;
$$;
revoke all on function public.get_public_service_available_slots(uuid,uuid,date) from public;
grant execute on function public.get_public_service_available_slots(uuid,uuid,date) to anon,authenticated;
