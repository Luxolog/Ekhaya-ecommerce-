-- Serialize new PayFast pending attempts against reservation expiry and
-- reject confirmation for orders whose unpaid checkout window has expired.
-- This closes the no-attempt expiry vs late payment-start race.

create or replace function private.guard_pending_payfast_transaction_order_state()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_payment_status text;
begin
  if new.provider <> 'payfast' or new.status <> 'pending' or new.order_id is null then
    return new;
  end if;

  select payment_status
    into v_payment_status
  from public.orders
  where id = new.order_id
    and store_id = new.store_id
  for update;

  if not found or v_payment_status not in ('unpaid', 'pending') then
    raise exception 'Order is not eligible for a new PayFast payment attempt.';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_pending_payfast_transaction_order_state
  on public.payment_transactions;

create trigger guard_pending_payfast_transaction_order_state
before insert or update of order_id, store_id, provider, status
on public.payment_transactions
for each row
execute function private.guard_pending_payfast_transaction_order_state();

revoke all on function private.guard_pending_payfast_transaction_order_state() from public, anon, authenticated;

-- Replace confirmation with an explicit allowed-order-state check. A pending
-- transaction cannot revive an order already failed by expiry/reconciliation.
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
  select * into v_tx
  from public.payment_transactions
  where id = p_transaction_id and provider = 'payfast'
  for update;
  if not found then return false; end if;

  select * into v_order
  from public.orders
  where id = v_tx.order_id and store_id = v_tx.store_id
  for update;
  if not found then return false; end if;

  if v_tx.status = 'succeeded' then return true; end if;
  if v_tx.status <> 'pending'
     or v_order.payment_status not in ('unpaid', 'pending') then
    return false;
  end if;
  if round(v_tx.amount,2) <> round(p_amount,2)
     or round(v_order.grand_total,2) <> round(p_amount,2) then
    return false;
  end if;

  update public.payment_transactions
  set status = 'succeeded',
      provider_transaction_id = p_provider_transaction_id,
      provider_payload = coalesce(provider_payload,'{}'::jsonb) || coalesce(p_payload,'{}'::jsonb),
      updated_at = now()
  where id = p_transaction_id;

  update public.order_stock_reservations
  set status = 'committed', settled_at = now()
  where order_id = v_order.id and status = 'reserved';

  update public.orders
  set payment_status = 'paid', status = 'paid', updated_at = now()
  where id = v_order.id;

  return true;
end;
$$;

revoke all on function public.confirm_payfast_payment(uuid,text,numeric,jsonb) from public, anon, authenticated;
grant execute on function public.confirm_payfast_payment(uuid,text,numeric,jsonb) to service_role;

-- Recheck after acquiring the order lock. If payment initiation inserted its
-- transaction first, expiry must leave the reservation intact. If expiry got
-- the order lock first, the payment insert trigger above waits and then rejects
-- the now-failed order.
create or replace function public.expire_stale_payfast_reservations(
  p_cutoff timestamptz default now()
) returns integer
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_tx public.payment_transactions%rowtype;
  v_order public.orders%rowtype;
  v_reservation public.order_stock_reservations%rowtype;
  v_released integer := 0;
  v_claimed_reservation_id uuid;
begin
  for v_tx in
    select pt.*
    from public.payment_transactions pt
    join public.orders o on o.id = pt.order_id
    where pt.provider = 'payfast'
      and pt.status = 'pending'
      and pt.created_at <= p_cutoff - interval '30 minutes'
      and o.payment_status in ('unpaid','pending')
    order by pt.created_at
    for update of pt skip locked
  loop
    select * into v_order
    from public.orders
    where id = v_tx.order_id and store_id = v_tx.store_id
    for update;
    if not found or v_order.payment_status = 'paid' then continue; end if;

    update public.payment_transactions
    set status = 'failed',
        provider_payload = coalesce(provider_payload,'{}'::jsonb) ||
          jsonb_build_object('reconciliation_reason','payment_window_expired'),
        updated_at = now()
    where id = v_tx.id and status = 'pending';

    if not found then continue; end if;

    for v_reservation in
      select *
      from public.order_stock_reservations
      where order_id = v_order.id and status = 'reserved'
      for update
    loop
      update public.products
      set inventory_quantity = inventory_quantity + v_reservation.quantity,
          updated_at = now()
      where id = v_reservation.product_id
        and store_id = v_reservation.store_id;

      update public.order_stock_reservations
      set status = 'released', settled_at = now()
      where id = v_reservation.id and status = 'reserved';
      if found then v_released := v_released + 1; end if;
    end loop;

    update public.orders
    set payment_status = 'failed', updated_at = now()
    where id = v_order.id and payment_status <> 'paid';
  end loop;

  -- Also release reservations for abandoned checkouts where no PayFast attempt
  -- was ever created. The order lock serializes this check against the
  -- payment_transactions insert trigger above.
  for v_reservation in
    select r.*
    from public.order_stock_reservations r
    join public.orders o on o.id = r.order_id
    where r.status = 'reserved'
      and r.expires_at <= p_cutoff
      and o.payment_status in ('unpaid','pending')
      and not exists (
        select 1 from public.payment_transactions pt
        where pt.order_id = r.order_id
          and pt.provider = 'payfast'
          and pt.status in ('pending','succeeded')
      )
    order by r.expires_at
  loop
    select * into v_order
    from public.orders
    where id = v_reservation.order_id
    for update;
    if not found or v_order.payment_status = 'paid' then continue; end if;

    if exists (
      select 1 from public.payment_transactions pt
      where pt.order_id = v_order.id
        and pt.provider = 'payfast'
        and pt.status in ('pending','succeeded')
    ) then
      continue;
    end if;

    v_claimed_reservation_id := null;
    update public.order_stock_reservations
    set status = 'released', settled_at = now()
    where id = v_reservation.id and status = 'reserved'
    returning id into v_claimed_reservation_id;

    if v_claimed_reservation_id is not null then
      update public.products
      set inventory_quantity = inventory_quantity + v_reservation.quantity,
          updated_at = now()
      where id = v_reservation.product_id
        and store_id = v_reservation.store_id;
      v_released := v_released + 1;
    end if;

    update public.orders
    set payment_status = 'failed', updated_at = now()
    where id = v_order.id and payment_status <> 'paid';
  end loop;

  return v_released;
end;
$$;

revoke all on function public.expire_stale_payfast_reservations(timestamptz) from public, anon, authenticated;
grant execute on function public.expire_stale_payfast_reservations(timestamptz) to service_role;

