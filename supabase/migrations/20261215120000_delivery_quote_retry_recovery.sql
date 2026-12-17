-- Make merchant delivery-quote confirmation safely repeatable for recovery.
-- A retry may prepare payment instructions again only when the confirmed fee and
-- payment method are identical; it can never silently change an accepted quote.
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
  v_fee numeric := round(p_delivery_fee,2);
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

  -- Recovery path: the quote was already committed, but the previous request
  -- may have failed while creating EFT instructions or sending the email.
  if coalesce((v_order.fulfilment_details->>'fee_to_be_confirmed')::boolean,false) is not true then
    if v_order.payment_status='unpaid'
       and v_order.fulfilment_method='delivery'
       and v_order.fulfilment_details ? 'delivery_fee_confirmed_at'
       and v_order.shipping_total=v_fee
       and v_order.payment_method=p_payment_method then
      return query select v_order.id,v_order.order_number,v_order.grand_total,v_order.shipping_total,v_order.payment_method;
      return;
    end if;
    raise exception 'This order is not waiting for this delivery fee. A confirmed quote cannot be changed by retrying.';
  end if;

  if v_order.payment_status <> 'unpaid' or v_order.fulfilment_method <> 'delivery' then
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
  set shipping_total=v_fee,
      grand_total=round(subtotal-discount_total+tax_total+v_fee,2),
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
