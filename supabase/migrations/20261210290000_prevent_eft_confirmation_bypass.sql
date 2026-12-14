-- Prevent the legacy offline-payment confirmation RPC from bypassing the
-- proof-review requirement when a merchant has enabled the paid-plan EFT flow.
create or replace function public.confirm_store_offline_order_payment(p_order_id uuid)
returns table(order_id uuid, payment_status text, status text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_order public.orders%rowtype;
  v_store public.stores%rowtype;
begin
  if v_uid is null then
    raise exception 'Sign in to confirm an offline payment.';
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

  if not found or (
    v_store.owner_user_id <> v_uid
    and not exists (
      select 1
      from public.store_members m
      where m.store_id = v_order.store_id
        and m.user_id = v_uid
        and m.role in ('owner','admin')
    )
  ) then
    raise exception 'Only the store owner or an administrator can confirm offline payments.';
  end if;

  -- EFT-enabled paid-plan orders must be reconciled through the secure proof
  -- submission and review workflow. Never allow this legacy RPC to bypass it.
  if coalesce(v_store.storefront_appearance ->> 'eft_enabled', 'false') = 'true' then
    raise exception 'This store uses the EFT proof workflow. Review submitted proof and use the EFT confirmation action.';
  end if;

  if v_order.payment_status = 'paid' then
    return query select v_order.id, v_order.payment_status, v_order.status;
    return;
  end if;

  if v_order.payment_status <> 'unpaid' or v_order.status <> 'pending' then
    raise exception 'Only unpaid pending orders can be confirmed as offline payments.';
  end if;

  if exists (
    select 1
    from public.payment_transactions pt
    where pt.order_id = v_order.id
  ) then
    raise exception 'This order has an online payment attempt. Its provider must confirm the payment.';
  end if;

  update public.orders
  set payment_status = 'paid',
      status = 'paid',
      updated_at = now()
  where id = v_order.id
  returning id, orders.payment_status, orders.status
  into order_id, payment_status, status;

  return next;
end;
$function$;

revoke all on function public.confirm_store_offline_order_payment(uuid) from public, anon;
grant execute on function public.confirm_store_offline_order_payment(uuid) to authenticated;
