-- Keep order fulfilment permissions consistent with store manager permissions.
create or replace function public.update_store_order_fulfillment(
 p_order_id uuid,p_status text,p_courier_name text default null,p_tracking_number text default null,p_tracking_url text default null
)
returns table(order_id uuid,status text,courier_name text,tracking_number text,tracking_url text,dispatched_at timestamptz,delivered_at timestamptz)
language plpgsql security definer set search_path=public,private,auth
as $$
declare v_order public.orders%rowtype; v_uid uuid:=auth.uid();
begin
 if v_uid is null then raise exception 'Sign in to update order fulfilment.'; end if;
 if p_status not in ('pending','processing','dispatched','delivered','cancelled') then raise exception 'Choose a valid fulfilment status.'; end if;
 if nullif(trim(coalesce(p_tracking_url,'')),'') is not null and trim(p_tracking_url) !~* '^https?://' then raise exception 'Tracking URL must start with http:// or https://.'; end if;
 select * into v_order from public.orders where id=p_order_id;
 if not found then raise exception 'Order not found.'; end if;
 if not exists(select 1 from public.stores s where s.id=v_order.store_id and (s.owner_user_id=v_uid or exists(select 1 from public.store_members m where m.store_id=s.id and m.user_id=v_uid and m.role in ('owner','admin','manager')))) then raise exception 'You do not have permission to manage this order.'; end if;
 update public.orders set status=p_status,
 courier_name=case when p_courier_name is null then courier_name else nullif(left(trim(p_courier_name),100),'') end,
 tracking_number=case when p_tracking_number is null then tracking_number else nullif(left(trim(p_tracking_number),120),'') end,
 tracking_url=case when p_tracking_url is null then tracking_url else nullif(left(trim(p_tracking_url),500),'') end,
 dispatched_at=case when p_status='dispatched' then coalesce(dispatched_at,now()) else dispatched_at end,
 delivered_at=case when p_status='delivered' then coalesce(delivered_at,now()) else delivered_at end,updated_at=now()
 where id=p_order_id;
 return query select o.id,o.status,o.courier_name,o.tracking_number,o.tracking_url,o.dispatched_at,o.delivered_at from public.orders o where o.id=p_order_id;
end $$;

-- Release only the reservations created for this order. Marking each row released
-- in the same transaction prevents the expiry worker from restoring the same stock twice.
create or replace function public.fail_payfast_payment(
 p_transaction_id uuid,
 p_provider_payload jsonb
) returns boolean
language plpgsql
security definer
set search_path=public,private
as $$
declare
 v_tx public.payment_transactions%rowtype;
 v_order public.orders%rowtype;
 v_reservation public.order_stock_reservations%rowtype;
begin
 select * into v_tx
 from public.payment_transactions
 where id=p_transaction_id and provider='payfast'
 for update;
 if not found then return false; end if;
 if v_tx.status='succeeded' then return false; end if;
 if v_tx.status='failed' then return true; end if;

 update public.payment_transactions
 set status='failed',
     provider_payload=coalesce(provider_payload,'{}'::jsonb)||coalesce(p_provider_payload,'{}'::jsonb),
     updated_at=now()
 where id=p_transaction_id and status='pending';
 if not found then return false; end if;

 if v_tx.order_id is not null then
  select * into v_order
  from public.orders
  where id=v_tx.order_id and store_id=v_tx.store_id
  for update;
  if found and v_order.payment_status<>'paid' then
   update public.orders
   set payment_status='failed',updated_at=now()
   where id=v_order.id and payment_status<>'paid';

   for v_reservation in
    select * from public.order_stock_reservations
    where order_id=v_order.id and status='reserved'
    for update
   loop
    update public.products
    set inventory_quantity=inventory_quantity+v_reservation.quantity,updated_at=now()
    where id=v_reservation.product_id and store_id=v_reservation.store_id;

    update public.order_stock_reservations
    set status='released',settled_at=now()
    where id=v_reservation.id and status='reserved';
   end loop;
  end if;
 end if;
 return true;
end;
$$;
revoke all on function public.fail_payfast_payment(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.fail_payfast_payment(uuid,jsonb) to service_role;

-- Settle PayFast stock reservations atomically with successful payment confirmation.
create or replace function public.confirm_payfast_payment(
 p_transaction_id uuid,
 p_provider_transaction_id text,
 p_amount numeric,
 p_payload jsonb
) returns boolean
language plpgsql
security definer
set search_path=public,private
as $$
declare
 v_tx public.payment_transactions%rowtype;
 v_order public.orders%rowtype;
begin
 select * into v_tx from public.payment_transactions
 where id=p_transaction_id and provider='payfast' for update;
 if not found then return false; end if;
 select * into v_order from public.orders
 where id=v_tx.order_id and store_id=v_tx.store_id for update;
 if not found then return false; end if;
 if v_tx.status='succeeded' then return true; end if;
 if v_tx.status<>'pending' or v_order.payment_status='paid' then return false; end if;
 if round(v_tx.amount,2)<>round(p_amount,2)
    or round(v_order.grand_total,2)<>round(p_amount,2) then return false; end if;

 update public.payment_transactions
 set status='succeeded',provider_transaction_id=p_provider_transaction_id,
     provider_payload=coalesce(provider_payload,'{}'::jsonb)||coalesce(p_payload,'{}'::jsonb),
     updated_at=now()
 where id=p_transaction_id;
 update public.order_stock_reservations
 set status='committed',settled_at=now()
 where order_id=v_order.id and status='reserved';
 update public.orders set payment_status='paid',status='paid',updated_at=now()
 where id=v_order.id;
 return true;
end;
$$;
revoke all on function public.confirm_payfast_payment(uuid,text,numeric,jsonb) from public,anon,authenticated;
grant execute on function public.confirm_payfast_payment(uuid,text,numeric,jsonb) to service_role;
