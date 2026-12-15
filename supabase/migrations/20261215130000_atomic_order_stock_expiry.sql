-- Expire inventory reservations atomically per order. The order row is the
-- serialization point shared with payment confirmation and cancellation.
create or replace function public.release_expired_order_stock_reservations(p_limit integer default 100)
returns integer
language plpgsql
security definer
set search_path=public,private
as $$
declare
  v_order public.orders%rowtype;
  v_tx public.payment_transactions%rowtype;
  v_reservation public.order_stock_reservations%rowtype;
  v_released integer := 0;
begin
  if p_limit is null or p_limit < 1 or p_limit > 1000 then
    raise exception 'Reservation release batch size must be between 1 and 1000.';
  end if;

  -- The limit is now a number of orders, not individual item reservations.
  -- Never partially expire a multi-item order: all its reservations must have
  -- reached expiry before any inventory is restored.
  for v_order in
    select o.*
    from public.orders o
    where o.payment_status in ('unpaid','pending')
      and exists (
        select 1 from public.order_stock_reservations r
        where r.order_id=o.id and r.store_id=o.store_id
          and r.status='reserved' and r.expires_at <= now()
      )
      and not exists (
        select 1 from public.order_stock_reservations r
        where r.order_id=o.id and r.store_id=o.store_id
          and r.status='reserved' and r.expires_at > now()
      )
      and not exists (
        select 1 from public.payment_transactions tx
        where tx.order_id=o.id and tx.store_id=o.store_id and tx.status='succeeded'
      )
    order by (
      select min(r.expires_at) from public.order_stock_reservations r
      where r.order_id=o.id and r.store_id=o.store_id and r.status='reserved'
    ), o.id
    limit p_limit
    for update of o skip locked
  loop
    -- Keep the lock order consistent: order, payment transactions, reservations.
    -- PayFast confirmation/failure functions below use the same order.
    for v_tx in
      select tx.* from public.payment_transactions tx
      where tx.order_id=v_order.id and tx.store_id=v_order.store_id
        and tx.status='pending'
      order by tx.id
      for update
    loop
      update public.payment_transactions
      set status='failed',
          provider_payload=coalesce(provider_payload,'{}'::jsonb) ||
            jsonb_build_object('reason','payment_window_expired','expired_at',now()),
          updated_at=now()
      where id=v_tx.id and status='pending';
    end loop;

    for v_reservation in
      select r.* from public.order_stock_reservations r
      where r.order_id=v_order.id and r.store_id=v_order.store_id
        and r.status='reserved' and r.expires_at <= now()
      order by r.id
      for update
    loop
      update public.products
      set inventory_quantity=inventory_quantity+v_reservation.quantity,
          updated_at=now()
      where id=v_reservation.product_id and store_id=v_reservation.store_id;

      update public.order_stock_reservations
      set status='released',settled_at=now()
      where id=v_reservation.id and status='reserved';
      if found then v_released := v_released + 1; end if;
    end loop;

    update public.orders
    set payment_status='failed',updated_at=now()
    where id=v_order.id and store_id=v_order.store_id
      and payment_status in ('unpaid','pending')
      and not exists (
        select 1 from public.payment_transactions tx
        where tx.order_id=v_order.id and tx.store_id=v_order.store_id and tx.status='succeeded'
      );
  end loop;

  return v_released;
end;
$$;

-- Serialize PayFast confirmation by locking the order before its transaction.
-- This is the same lock order used by expiry and merchant cancellation.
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
 v_lookup public.payment_transactions%rowtype;
 v_tx public.payment_transactions%rowtype;
 v_order public.orders%rowtype;
begin
 select * into v_lookup from public.payment_transactions
 where id=p_transaction_id and provider='payfast';
 if not found or v_lookup.order_id is null then return false; end if;

 select * into v_order from public.orders
 where id=v_lookup.order_id and store_id=v_lookup.store_id
 for update;
 if not found then return false; end if;

 select * into v_tx from public.payment_transactions
 where id=p_transaction_id and provider='payfast'
 for update;
 if not found or v_tx.order_id<>v_order.id or v_tx.store_id<>v_order.store_id then return false; end if;
 if v_tx.status='succeeded' then return true; end if;
 if v_tx.status<>'pending' or v_order.payment_status not in ('unpaid','pending') then return false; end if;
 if round(v_tx.amount,2)<>round(p_amount,2)
    or round(v_order.grand_total,2)<>round(p_amount,2) then return false; end if;

 update public.payment_transactions
 set status='succeeded',provider_transaction_id=p_provider_transaction_id,
     provider_payload=coalesce(provider_payload,'{}'::jsonb)||coalesce(p_payload,'{}'::jsonb),
     updated_at=now()
 where id=p_transaction_id;
 update public.order_stock_reservations
 set status='committed',settled_at=now()
 where order_id=v_order.id and store_id=v_order.store_id and status='reserved';
 update public.orders set payment_status='paid',status='paid',updated_at=now()
 where id=v_order.id and store_id=v_order.store_id;
 return true;
end;
$$;
revoke all on function public.confirm_payfast_payment(uuid,text,numeric,jsonb) from public,anon,authenticated;
grant execute on function public.confirm_payfast_payment(uuid,text,numeric,jsonb) to service_role;

-- Serialize failed PayFast callbacks with the same order-first lock order.
create or replace function public.fail_payfast_payment(
 p_transaction_id uuid,
 p_provider_payload jsonb
) returns boolean
language plpgsql
security definer
set search_path=public,private
as $$
declare
 v_lookup public.payment_transactions%rowtype;
 v_tx public.payment_transactions%rowtype;
 v_order public.orders%rowtype;
 v_reservation public.order_stock_reservations%rowtype;
begin
 select * into v_lookup from public.payment_transactions
 where id=p_transaction_id and provider='payfast';
 if not found then return false; end if;

 if v_lookup.order_id is not null then
  select * into v_order from public.orders
  where id=v_lookup.order_id and store_id=v_lookup.store_id
  for update;
  if not found then return false; end if;
 end if;

 select * into v_tx from public.payment_transactions
 where id=p_transaction_id and provider='payfast'
 for update;
 if not found then return false; end if;
 if v_tx.status='succeeded' then return false; end if;
 if v_tx.status='failed' then return true; end if;
 if v_tx.order_id is not null and v_order.payment_status='paid' then return false; end if;

 update public.payment_transactions
 set status='failed',
     provider_payload=coalesce(provider_payload,'{}'::jsonb)||coalesce(p_provider_payload,'{}'::jsonb),
     updated_at=now()
 where id=p_transaction_id and status='pending';
 if not found then return false; end if;

 if v_tx.order_id is not null then
  update public.orders
  set payment_status='failed',updated_at=now()
  where id=v_order.id and store_id=v_order.store_id and payment_status<>'paid';

  for v_reservation in
   select * from public.order_stock_reservations
   where order_id=v_order.id and store_id=v_order.store_id and status='reserved'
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
 return true;
end;
$$;
revoke all on function public.fail_payfast_payment(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.fail_payfast_payment(uuid,jsonb) to service_role;
