create or replace function public.prevent_service_booking_overlap()
returns trigger language plpgsql security definer set search_path='' as $$
declare h public.store_service_hours%rowtype; has_hours boolean;
begin
 if new.status not in ('cancelled','declined') then
  perform pg_advisory_xact_lock(hashtextextended(new.service_id::text,0));
  select * into h from public.store_service_hours
   where store_id=new.store_id and weekday=extract(dow from new.requested_start)::smallint;
  has_hours:=found;
  if has_hours then
   if h.is_closed then
    raise exception 'The business is closed on the selected day.' using errcode='23514';
   end if;
   if new.requested_start::time < h.opens_at or new.requested_end::time > h.closes_at then
    raise exception 'The selected time is outside the business opening hours.' using errcode='23514';
   end if;
  end if;
  if exists(select 1 from public.service_bookings b where b.service_id=new.service_id and b.id is distinct from new.id
   and b.status not in ('cancelled','declined')
   and tstzrange(b.requested_start,b.requested_end,'[)') && tstzrange(new.requested_start,new.requested_end,'[)')) then
   raise exception 'This service already has a booking request at that time. Please choose another time.' using errcode='23P01';
  end if;
 end if;
 return new;
end $$;