-- Record the stock already deducted atomically by place_storefront_order as a
-- reservation. Payment success commits the reservation; terminal payment failure
-- releases it exactly once. The ledger is internal and service-role only.

create table if not exists public.order_stock_reservations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  order_item_id uuid not null unique references public.order_items(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  store_id uuid not null references public.stores(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  status text not null default 'reserved' check (status in ('reserved','committed','released')),
  reserved_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 minutes'),
  settled_at timestamptz
);

create index if not exists order_stock_reservations_expiry_idx
  on public.order_stock_reservations(expires_at)
  where status = 'reserved';

alter table public.order_stock_reservations enable row level security;
revoke all on public.order_stock_reservations from public, anon, authenticated;
grant all on public.order_stock_reservations to service_role;

create or replace function private.record_order_stock_reservation()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_product public.products%rowtype;
  v_store_id uuid;
begin
  if new.product_id is null then return new; end if;

  select * into v_product
  from public.products
  where id = new.product_id
  for update;

  if not found or not v_product.track_inventory or v_product.allow_backorder then
    return new;
  end if;

  select store_id into v_store_id from public.orders where id = new.order_id;
  if v_store_id is null or v_store_id <> v_product.store_id then
    raise exception 'Cannot reserve inventory for an order from another store.';
  end if;

  insert into public.order_stock_reservations(
    order_id, order_item_id, product_id, store_id, quantity
  ) values (
    new.order_id, new.id, v_product.id, v_store_id, new.quantity
  );

  return new;
end;
$$;

drop trigger if exists record_order_stock_reservation_after_item on public.order_items;
create trigger record_order_stock_reservation_after_item
after insert on public.order_items
for each row execute function private.record_order_stock_reservation();

-- A durable, deduplicated event is created in the same transaction as the paid
-- transition. A future dispatcher can consume it without trusting browser returns.
create table if not exists public.order_fulfillment_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  event_type text not null check (event_type in ('payment_confirmed')),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','processing','completed','failed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  unique(order_id, event_type)
);

alter table public.order_fulfillment_events enable row level security;
revoke all on public.order_fulfillment_events from public, anon, authenticated;
grant all on public.order_fulfillment_events to service_role;

create or replace function private.enqueue_paid_order_fulfillment_event()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if new.payment_status = 'paid' and old.payment_status is distinct from 'paid' then
    insert into public.order_fulfillment_events(order_id, store_id, event_type, payload)
    values (
      new.id,
      new.store_id,
      'payment_confirmed',
      jsonb_build_object(
        'order_id', new.id,
        'order_number', new.order_number,
        'customer_email', new.customer_email,
        'currency', new.currency,
        'grand_total', new.grand_total
      )
    )
    on conflict (order_id, event_type) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists enqueue_paid_order_fulfillment_event_after_update on public.orders;
create trigger enqueue_paid_order_fulfillment_event_after_update
after update of payment_status on public.orders
for each row execute function private.enqueue_paid_order_fulfillment_event();

-- Replace the confirmation function so successful payment commits the existing
-- reservation; inventory is not deducted a second time.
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
  if v_tx.status <> 'pending' or v_order.payment_status = 'paid' then return false; end if;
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

-- Terminal failed/cancelled ITNs release each reservation once. The transaction
-- and order locks serialize this against a successful ITN; a succeeded payment
-- can never be released by a later failure notification.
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
  where id = p_transaction_id and provider = 'payfast'
  for update;
  if not found then return false; end if;
  if v_tx.status = 'succeeded' then return false; end if;
  if v_tx.status = 'failed' then return true; end if;

  if v_tx.order_id is not null then
    select * into v_order
    from public.orders
    where id = v_tx.order_id and store_id = v_tx.store_id
    for update;
  end if;

  update public.payment_transactions
  set status = 'failed',
      provider_payload = coalesce(provider_payload,'{}'::jsonb) || coalesce(p_provider_payload,'{}'::jsonb),
      updated_at = now()
  where id = p_transaction_id;

  if found and v_order.id is not null and v_order.payment_status <> 'paid' then
    for v_reservation in
      select * from public.order_stock_reservations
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
    end loop;

    update public.orders
    set payment_status = 'failed', updated_at = now()
    where id = v_order.id and payment_status <> 'paid';
  end if;

  return true;
end;
$$;

revoke all on function public.fail_payfast_payment(uuid,jsonb) from public, anon, authenticated;
grant execute on function public.fail_payfast_payment(uuid,jsonb) to service_role;


-- Service-role reconciliation for abandoned checkout/payment windows. The
-- payment transaction is locked before the order, matching the ITN RPC lock
-- order. Once marked failed, a late success ITN cannot confirm or fulfil it.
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
  -- was ever created. Do not touch orders with a pending or succeeded attempt.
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

    -- Claim the reservation after locking its order. Only the transaction
    -- that changes reserved -> released may restore the inventory quantity.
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

