-- Prevent overlapping active requests for the same service, including concurrent submissions.
create or replace function public.prevent_service_booking_overlap()
returns trigger
language plpgsql
security definer
set search_path=''
as $$
begin
 if new.status not in ('cancelled','declined') then
  perform pg_advisory_xact_lock(hashtextextended(new.service_id::text,0));
  if exists(
   select 1 from public.service_bookings b
   where b.service_id=new.service_id
    and b.id is distinct from new.id
    and b.status not in ('cancelled','declined')
    and tstzrange(b.requested_start,b.requested_end,'[)') && tstzrange(new.requested_start,new.requested_end,'[)')
  ) then
   raise exception 'This service already has a booking request at that time. Please choose another time.' using errcode='23P01';
  end if;
 end if;
 return new;
end;
$$;
drop trigger if exists service_booking_no_overlap on public.service_bookings;
create trigger service_booking_no_overlap
before insert or update of service_id,requested_start,requested_end,status
on public.service_bookings
for each row execute function public.prevent_service_booking_overlap();
