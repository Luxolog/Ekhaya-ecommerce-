-- Optional staff-specific working hours. When configured for a weekday,
-- an assigned staff member must be available for the entire requested interval.
create table if not exists public.store_service_staff_hours (
 id uuid primary key default gen_random_uuid(),
 store_id uuid not null,
 staff_id uuid not null,
 weekday smallint not null check(weekday between 0 and 6),
 opens_at time not null,
 closes_at time not null,
 is_closed boolean not null default false,
 created_at timestamptz not null default now(),
 constraint staff_service_hours_range check(is_closed or closes_at>opens_at),
 unique(staff_id,weekday),
 constraint staff_service_hours_staff_fk foreign key(store_id,staff_id)
  references public.store_service_staff(store_id,id) on delete cascade
);
create index if not exists store_service_staff_hours_lookup_idx
 on public.store_service_staff_hours(store_id,staff_id,weekday);
alter table public.store_service_staff_hours enable row level security;
drop policy if exists "Store members manage staff service hours" on public.store_service_staff_hours;
create policy "Store members manage staff service hours"
 on public.store_service_staff_hours for all to authenticated
 using(exists(select 1 from public.store_members sm where sm.store_id=store_service_staff_hours.store_id and sm.user_id=auth.uid() and sm.role in ('owner','admin','manager')))
 with check(exists(select 1 from public.store_members sm where sm.store_id=store_service_staff_hours.store_id and sm.user_id=auth.uid() and sm.role in ('owner','admin','manager')));
grant select,insert,update,delete on public.store_service_staff_hours to authenticated;

create or replace function public.prevent_service_booking_overlap()
returns trigger language plpgsql security definer set search_path='' as $$
declare
 h public.store_service_hours%rowtype;
 sh public.store_service_staff_hours%rowtype;
 has_hours boolean;
 has_staff_hours boolean;
begin
 if new.status not in ('cancelled','declined') then
  perform pg_advisory_xact_lock(hashtextextended(new.service_id::text,0));
  select * into h from public.store_service_hours
   where store_id=new.store_id and weekday=extract(dow from new.requested_start)::smallint;
  has_hours:=found;
  if has_hours then
   if h.is_closed then raise exception 'The business is closed on the selected day.' using errcode='23514'; end if;
   if new.requested_start::time < h.opens_at or new.requested_end::time > h.closes_at then
    raise exception 'The selected time is outside the business opening hours.' using errcode='23514';
   end if;
  end if;
  if new.assigned_staff_id is not null then
   if not exists(select 1 from public.store_service_staff s where s.id=new.assigned_staff_id and s.store_id=new.store_id and s.is_active) then
    raise exception 'The assigned team member is not active for this business.' using errcode='23514';
   end if;
   select * into sh from public.store_service_staff_hours
    where store_id=new.store_id and staff_id=new.assigned_staff_id
      and weekday=extract(dow from new.requested_start)::smallint;
   has_staff_hours:=found;
   if has_staff_hours then
    if sh.is_closed then raise exception 'The assigned team member is unavailable on the selected day.' using errcode='23514'; end if;
    if new.requested_start::time < sh.opens_at or new.requested_end::time > sh.closes_at then
     raise exception 'The booking falls outside the assigned team member working hours.' using errcode='23514';
    end if;
   end if;
   if exists(select 1 from public.service_bookings b where b.assigned_staff_id=new.assigned_staff_id
    and b.id is distinct from new.id and b.status not in ('cancelled','declined')
    and tstzrange(b.requested_start,b.requested_end,'[)') && tstzrange(new.requested_start,new.requested_end,'[)')) then
    raise exception 'The assigned team member already has a booking at that time.' using errcode='23P01';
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
