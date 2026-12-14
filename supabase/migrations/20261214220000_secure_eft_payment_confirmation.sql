-- Secure offline EFT order recording and merchant payment confirmation.
create unique index if not exists payment_transactions_one_pending_manual_order_uidx
  on public.payment_transactions(order_id)
  where provider = 'manual' and status = 'pending' and order_id is not null;

create or replace function public.record_storefront_eft_order(
  p_order_id uuid,
  p_store_slug text
) returns boolean
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_order public.orders%rowtype;
begin
  select o.* into v_order
  from public.orders o
  join public.stores s on s.id = o.store_id
  join public.store_eft_settings e on e.store_id = s.id
  where o.id = p_order_id
    and s.slug = p_store_slug
    and s.status = 'published'
    and e.enabled = true
  for update of o;

  if not found or v_order.payment_status <> 'unpaid'
     or v_order.payment_method <> 'eft' then
    return false;
  end if;

  insert into public.payment_transactions(store_id, order_id, provider, amount, currency, status, provider_payload)
  values (
    v_order.store_id, v_order.id, 'manual', v_order.grand_total, v_order.currency,
    'pending', jsonb_build_object('method', 'eft', 'recorded_at', now())
  )
  on conflict (order_id) where provider = 'manual' and status = 'pending' and order_id is not null
  do nothing;

  -- Manual EFT needs a longer settlement window than a card checkout.
  update public.order_stock_reservations
  set expires_at = now() + interval '24 hours'
  where order_id = v_order.id and status = 'reserved';

  return true;
end;
$$;
revoke all on function public.record_storefront_eft_order(uuid,text) from public, authenticated;
grant execute on function public.record_storefront_eft_order(uuid,text) to anon, authenticated;

create or replace function public.confirm_store_eft_payment(
  p_order_id uuid,
  p_store_id uuid
) returns boolean
language plpgsql
security definer
set search_path = public, private, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_order public.orders%rowtype;
  v_tx public.payment_transactions%rowtype;
begin
  if v_uid is null then raise exception 'Sign in to verify this payment.'; end if;

  if not exists (
    select 1 from public.stores s
    where s.id = p_store_id
      and (s.owner_user_id = v_uid or private.is_store_manager(s.id))
  ) then
    raise exception 'You do not have permission to verify payments for this store.';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id and store_id = p_store_id
  for update;

  if not found then raise exception 'Order not found.'; end if;

  if v_order.payment_status = 'paid' then
    return exists (
      select 1 from public.payment_transactions
      where order_id = p_order_id and store_id = p_store_id
        and provider = 'manual' and status = 'succeeded'
        and provider_payload->>'method' = 'eft'
    );
  end if;

  if v_order.payment_status <> 'unpaid' or v_order.payment_method <> 'eft' then
    raise exception 'This order is not awaiting EFT payment.';
  end if;

  select * into v_tx
  from public.payment_transactions
  where order_id = p_order_id
    and store_id = p_store_id
    and provider = 'manual'
    and status = 'pending'
    and provider_payload->>'method' = 'eft'
  for update;

  if not found or round(v_tx.amount,2) <> round(v_order.grand_total,2) then
    raise exception 'No matching EFT payment record was found.';
  end if;

  update public.payment_transactions
  set status = 'succeeded',
      provider_payload = coalesce(provider_payload,'{}'::jsonb) ||
        jsonb_build_object('verified_by',v_uid,'verified_at',now()),
      updated_at = now()
  where id = v_tx.id;

  update public.order_stock_reservations
  set status = 'committed', settled_at = now()
  where order_id = p_order_id and status = 'reserved';

  update public.orders
  set payment_status = 'paid', status = 'paid', updated_at = now()
  where id = p_order_id;

  insert into public.audit_logs(store_id,actor_user_id,action,resource_type,resource_id,metadata)
  values(p_store_id,v_uid,'eft_payment_verified','order',p_order_id::text,
    jsonb_build_object('amount',v_order.grand_total,'currency',v_order.currency,'transaction_id',v_tx.id));

  return true;
end;
$$;
revoke all on function public.confirm_store_eft_payment(uuid,uuid) from public, anon;
grant execute on function public.confirm_store_eft_payment(uuid,uuid) to authenticated;
