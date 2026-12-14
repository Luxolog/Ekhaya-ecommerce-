-- Idempotency ledger for customer and merchant order emails.
create table if not exists public.store_order_email_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  event_key text not null,
  status text not null default 'pending' check (status in ('pending','sent','failed')),
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(order_id,event_key)
);
alter table public.store_order_email_events enable row level security;
revoke all on public.store_order_email_events from public,anon,authenticated;
grant all on public.store_order_email_events to service_role;


-- Atomically claim an order email event so failed or interrupted delivery can be retried.
-- Each recipient has its own event, preventing a failed merchant email from duplicating
-- a customer email that was already sent successfully.
create or replace function public.claim_store_order_email_event(
  p_order_id uuid,
  p_event_key text
) returns boolean
language plpgsql
security definer
set search_path=public
as $
declare
  v_claimed_id uuid;
begin
  if p_event_key not in ('placed_customer','placed_merchant') then
    raise exception 'Unsupported order email event.';
  end if;

  insert into public.store_order_email_events(order_id,event_key,status,updated_at)
  values(p_order_id,p_event_key,'pending',now())
  on conflict(order_id,event_key) do update
    set status='pending',last_error=null,updated_at=now()
    where public.store_order_email_events.status='failed'
       or (public.store_order_email_events.status='pending'
           and public.store_order_email_events.updated_at < now()-interval '5 minutes')
  returning id into v_claimed_id;

  return v_claimed_id is not null;
end;
$;
revoke all on function public.claim_store_order_email_event(uuid,text) from public,anon,authenticated;
grant execute on function public.claim_store_order_email_event(uuid,text) to service_role;

-- Merchant confirmation of delivery quotes and fulfilment/payment safeguards.
create or replace function public.confirm_store_delivery_quote(
  p_order_id uuid,
  p_store_id uuid,
  p_delivery_fee numeric,
  p_payment_method text
) returns table(order_id uuid, order_number bigint, grand_total numeric, shipping_total numeric, payment_method text)
language plpgsql
security definer
set search_path=public,private,auth
as $$
declare
  v_uid uuid := auth.uid();
  v_order public.orders%rowtype;
  v_store public.stores%rowtype;
  v_payment_ready boolean := false;
begin
  if v_uid is null then raise exception 'Sign in to confirm this delivery fee.'; end if;
  if p_delivery_fee is null or p_delivery_fee < 0 or p_delivery_fee > 100000 then
    raise exception 'Enter a valid delivery fee.';
  end if;
  if p_payment_method is null or p_payment_method not in ('payfast','eft') then
    raise exception 'Choose an available payment method.';
  end if;

  select * into v_store from public.stores s
  where s.id=p_store_id
    and (s.owner_user_id=v_uid or exists (
      select 1 from public.store_members m
      where m.store_id=s.id and m.user_id=v_uid and m.role in ('owner','admin','manager')
    ));
  if not found then raise exception 'You do not have permission to manage this store.'; end if;

  select * into v_order from public.orders
  where id=p_order_id and store_id=p_store_id
  for update;
  if not found then raise exception 'Order not found.'; end if;
  if v_order.payment_status <> 'unpaid'
     or v_order.fulfilment_method <> 'delivery'
     or coalesce((v_order.fulfilment_details->>'fee_to_be_confirmed')::boolean,false) is not true then
    raise exception 'This order is not waiting for a delivery fee.';
  end if;

  if p_payment_method='eft' then
    select exists(select 1 from public.store_eft_settings e
      where e.store_id=p_store_id and e.enabled=true
        and length(trim(coalesce(e.account_name,'')))>=2
        and length(trim(coalesce(e.bank_name,'')))>=2
        and length(trim(coalesce(e.account_number,'')))>=4) into v_payment_ready;
  else
    select exists(select 1 from public.store_payment_secrets ps
      where ps.store_id=p_store_id and ps.provider='payfast'
        and ps.connection_status='verified') into v_payment_ready;
  end if;
  if not v_payment_ready then raise exception 'The selected payment method is not fully configured for this store.'; end if;

  update public.orders
  set shipping_total=round(p_delivery_fee,2),
      grand_total=round(subtotal-discount_total+tax_total+p_delivery_fee,2),
      payment_method=p_payment_method,
      fulfilment_details=coalesce(fulfilment_details,'{}'::jsonb) ||
        jsonb_build_object('fee_to_be_confirmed',false,'delivery_fee_confirmed_at',now(),'delivery_fee_confirmed_by',v_uid),
      updated_at=now()
  where id=p_order_id and store_id=p_store_id;

  return query select o.id,o.order_number,o.grand_total,o.shipping_total,o.payment_method
  from public.orders o where o.id=p_order_id;
end;
$$;
revoke all on function public.confirm_store_delivery_quote(uuid,uuid,numeric,text) from public,anon;
grant execute on function public.confirm_store_delivery_quote(uuid,uuid,numeric,text) to authenticated;

-- An unpaid order must never be marked dispatched or delivered.
create or replace function public.update_store_order_fulfillment(
 p_order_id uuid,p_status text,p_courier_name text default null,p_tracking_number text default null,p_tracking_url text default null
)
returns table(order_id uuid,status text,courier_name text,tracking_number text,tracking_url text,dispatched_at timestamptz,delivered_at timestamptz)
language plpgsql security definer set search_path=public,private,auth
as $$
declare v_order public.orders%rowtype; v_uid uuid:=auth.uid(); v_reservation public.order_stock_reservations%rowtype;
begin
 if v_uid is null then raise exception 'Sign in to update order fulfilment.'; end if;
 if p_status not in ('pending','processing','dispatched','delivered','cancelled') then raise exception 'Choose a valid fulfilment status.'; end if;
 if nullif(trim(coalesce(p_tracking_url,'')),'') is not null and trim(p_tracking_url) !~* '^https?://' then raise exception 'Tracking URL must start with http:// or https://.'; end if;
 select * into v_order from public.orders where id=p_order_id for update;
 if not found then raise exception 'Order not found.'; end if;
 if not exists(select 1 from public.stores s where s.id=v_order.store_id and (s.owner_user_id=v_uid or exists(select 1 from public.store_members m where m.store_id=s.id and m.user_id=v_uid and m.role in ('owner','admin','manager')))) then raise exception 'You do not have permission to manage this order.'; end if;
 if p_status in ('dispatched','delivered') and v_order.payment_status<>'paid' then
   raise exception 'Payment must be confirmed before an order can be dispatched or marked delivered.';
 end if;
 if p_status='cancelled' and v_order.payment_status='paid' then
   raise exception 'A paid order cannot be cancelled here. Process the refund first.';
 end if;
 if p_status='cancelled' and v_order.payment_status in ('unpaid','pending') then
   update public.payment_transactions as tx set status='failed', provider_payload=coalesce(tx.provider_payload,'{}'::jsonb)||jsonb_build_object('reason','order_cancelled'), updated_at=now()
   where tx.order_id=p_order_id and tx.store_id=v_order.store_id and tx.status='pending';
   for v_reservation in select r.* from public.order_stock_reservations as r where r.order_id=p_order_id and r.status='reserved' for update loop
     update public.products set inventory_quantity=inventory_quantity+v_reservation.quantity,updated_at=now()
     where id=v_reservation.product_id and store_id=v_reservation.store_id;
     update public.order_stock_reservations as r set status='released',settled_at=now() where r.id=v_reservation.id and r.status='reserved';
   end loop;
 end if;
 update public.orders as o set status=p_status,
   payment_status=case when p_status='cancelled' and o.payment_status in ('unpaid','pending') then 'failed' else o.payment_status end,
 courier_name=case when p_courier_name is null then o.courier_name else nullif(left(trim(p_courier_name),100),'') end,
 tracking_number=case when p_tracking_number is null then o.tracking_number else nullif(left(trim(p_tracking_number),120),'') end,
 tracking_url=case when p_tracking_url is null then o.tracking_url else nullif(left(trim(p_tracking_url),500),'') end,
 dispatched_at=case when p_status='dispatched' then coalesce(o.dispatched_at,now()) else o.dispatched_at end,
 delivered_at=case when p_status='delivered' then coalesce(o.delivered_at,now()) else o.delivered_at end,updated_at=now()
 where o.id=p_order_id;
 return query select o.id,o.status,o.courier_name,o.tracking_number,o.tracking_url,o.dispatched_at,o.delivered_at from public.orders o where o.id=p_order_id;
end $$;
revoke all on function public.update_store_order_fulfillment(uuid,text,text,text,text) from public,anon;
grant execute on function public.update_store_order_fulfillment(uuid,text,text,text,text) to authenticated;
