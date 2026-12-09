alter table public.orders
 add column if not exists courier_name text,
 add column if not exists tracking_number text,
 add column if not exists tracking_url text,
 add column if not exists dispatched_at timestamptz,
 add column if not exists delivered_at timestamptz;

create or replace function public.update_store_order_fulfillment(
 p_order_id uuid,
 p_status text,
 p_courier_name text default null,
 p_tracking_number text default null,
 p_tracking_url text default null
)
returns table(order_id uuid,status text,courier_name text,tracking_number text,tracking_url text,dispatched_at timestamptz,delivered_at timestamptz)
language plpgsql
security definer
set search_path=public,private,auth
as $$
declare
 v_order public.orders%rowtype;
 v_uid uuid:=auth.uid();
 v_courier text:=nullif(left(trim(coalesce(p_courier_name,'')),100),'');
 v_tracking text:=nullif(left(trim(coalesce(p_tracking_number,'')),120),'');
 v_url text:=nullif(left(trim(coalesce(p_tracking_url,'')),500),'');
begin
 if v_uid is null then raise exception 'Sign in to update order fulfilment.'; end if;
 if p_status not in ('pending','processing','dispatched','delivered','cancelled') then raise exception 'Choose a valid fulfilment status.'; end if;
 if v_url is not null and v_url !~* '^https?://' then raise exception 'Tracking URL must start with http:// or https://.'; end if;
 select o.* into v_order from public.orders o where o.id=p_order_id;
 if not found then raise exception 'Order not found.'; end if;
 if not exists (
   select 1 from public.stores s
   where s.id=v_order.store_id
    and (s.owner_user_id=v_uid or exists(
      select 1 from public.store_members m
      where m.store_id=s.id and m.user_id=v_uid and m.role in ('owner','admin')
    ))
 ) then raise exception 'You do not have permission to manage this order.'; end if;
 update public.orders set
  status=p_status,
  courier_name=v_courier,
  tracking_number=v_tracking,
  tracking_url=v_url,
  dispatched_at=case when p_status='dispatched' then coalesce(dispatched_at,now()) else dispatched_at end,
  delivered_at=case when p_status='delivered' then coalesce(delivered_at,now()) else delivered_at end,
  updated_at=now()
 where id=p_order_id;
 return query select o.id,o.status,o.courier_name,o.tracking_number,o.tracking_url,o.dispatched_at,o.delivered_at
 from public.orders o where o.id=p_order_id;
end $$;

revoke all on function public.update_store_order_fulfillment(uuid,text,text,text,text) from public,anon;
grant execute on function public.update_store_order_fulfillment(uuid,text,text,text,text) to authenticated;
