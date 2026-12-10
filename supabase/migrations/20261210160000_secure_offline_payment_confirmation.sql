-- Allow only a store owner/admin to confirm receipt of an offline payment.
-- Online payment attempts must be settled by their provider callback, never by this action.
create or replace function public.confirm_store_offline_order_payment(p_order_id uuid)
returns table(order_id uuid, payment_status text, status text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_order public.orders%rowtype;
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

  if not exists (
    select 1
    from public.stores s
    where s.id = v_order.store_id
      and (
        s.owner_user_id = v_uid
        or exists (
          select 1
          from public.store_members m
          where m.store_id = s.id
            and m.user_id = v_uid
            and m.role in ('owner','admin')
        )
      )
  ) then
    raise exception 'Only the store owner or an administrator can confirm offline payments.';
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
