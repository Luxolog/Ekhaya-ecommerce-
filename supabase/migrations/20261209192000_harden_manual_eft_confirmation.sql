-- Make manual EFT confirmation idempotent. A repeated merchant click or
-- retried RPC returns the already-confirmed state without inserting a second
-- payment transaction or dispatching another paid event.
create or replace function private.confirm_manual_eft_payment_impl(p_order_id uuid)
returns table(order_id uuid, payment_status text, status text)
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_store public.stores%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Please sign in to confirm this payment.';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;
  if not found then
    raise exception 'Order not found.';
  end if;

  select * into v_store
  from public.stores
  where id = v_order.store_id;
  if not found then
    raise exception 'Store not found.';
  end if;

  if v_store.owner_user_id <> auth.uid() and not exists (
    select 1
    from public.store_members m
    where m.store_id = v_order.store_id
      and m.user_id = auth.uid()
      and m.role in ('owner', 'admin', 'manager')
  ) then
    raise exception 'You are not authorised to confirm this payment.';
  end if;

  if coalesce(v_store.storefront_appearance ->> 'eft_enabled', 'false') <> 'true'
     or coalesce(v_store.settings #>> '{payment,eft,account_number}', '') = '' then
    raise exception 'EFT is not configured for this store.';
  end if;

  -- A retry after a successful EFT confirmation is a successful no-op.
  if v_order.payment_status = 'paid' then
    if exists (
      select 1 from public.payment_transactions as payment
      where payment.order_id = v_order.id
        and payment.store_id = v_order.store_id
        and payment.provider = 'manual'
        and payment.status = 'succeeded'
        and payment.provider_payload ->> 'method' = 'eft'
    ) then
      return query select v_order.id, 'paid'::text, v_order.status;
      return;
    end if;
    raise exception 'This order has already been paid using another payment method.';
  end if;

  if v_order.payment_status <> 'unpaid'
     or v_order.status not in ('pending', 'payment_pending') then
    raise exception 'This order is no longer awaiting an EFT payment.';
  end if;

  insert into public.payment_transactions (
    store_id, order_id, provider, amount, currency, status, provider_payload
  ) values (
    v_order.store_id, v_order.id, 'manual', v_order.grand_total,
    v_order.currency, 'succeeded',
    jsonb_build_object(
      'method', 'eft',
      'confirmed_by', auth.uid(),
      'confirmed_at', now()
    )
  );

  update public.order_stock_reservations as reservation
  set status = 'committed', settled_at = now()
  where reservation.order_id = v_order.id and reservation.status = 'reserved';

  update public.orders
  set payment_status = 'paid', status = 'paid', updated_at = now()
  where id = v_order.id;

  return query select v_order.id, 'paid'::text, 'paid'::text;
end;
$$;

revoke all on function private.confirm_manual_eft_payment_impl(uuid) from public, anon;
grant execute on function private.confirm_manual_eft_payment_impl(uuid) to authenticated;
