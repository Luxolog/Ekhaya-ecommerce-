-- Convert durable paid-order outbox events into deduplicated notification queue rows.
-- Delivery remains owned by the existing notification queue worker.
create or replace function public.dispatch_paid_order_fulfillment_events(p_batch_size integer default 50)
returns integer
language plpgsql
security definer
set search_path = public, private, auth
as $$
declare
  v_event public.order_fulfillment_events%rowtype;
  v_order public.orders%rowtype;
  v_store public.stores%rowtype;
  v_owner_email text;
  v_processed integer := 0;
  v_payload jsonb;
begin
  if p_batch_size < 1 or p_batch_size > 200 then
    raise exception 'Batch size must be between 1 and 200.';
  end if;

  for v_event in
    select * from public.order_fulfillment_events
    where status = 'pending'
    order by created_at
    limit p_batch_size
    for update skip locked
  loop
    select * into v_order from public.orders where id = v_event.order_id for update;
    if not found or v_order.payment_status <> 'paid' then
      update public.order_fulfillment_events set status = 'failed'
      where id = v_event.id and status = 'pending';
      continue;
    end if;

    select * into v_store from public.stores where id = v_order.store_id;
    select email into v_owner_email from auth.users where id = v_store.owner_user_id;

    v_payload := jsonb_build_object(
      'order_id', v_order.id,
      'order_number', v_order.order_number,
      'store_name', v_store.name,
      'customer_email', v_order.customer_email,
      'currency', v_order.currency,
      'grand_total', v_order.grand_total,
      'payment_status', v_order.payment_status
    );

    if v_order.customer_email is not null and length(trim(v_order.customer_email)) > 0 then
      insert into public.notification_queue(store_id,recipient,channel,template_key,payload,dedupe_key)
      values(v_order.store_id,v_order.customer_email,'email','order_paid_customer',v_payload,'order:'||v_order.id::text||':paid:customer')
      on conflict (dedupe_key) where dedupe_key is not null do nothing;
    end if;

    if v_owner_email is not null and length(trim(v_owner_email)) > 0 then
      insert into public.notification_queue(store_id,recipient,channel,template_key,payload,dedupe_key)
      values(v_order.store_id,v_owner_email,'email','order_paid_merchant',v_payload,'order:'||v_order.id::text||':paid:merchant')
      on conflict (dedupe_key) where dedupe_key is not null do nothing;
    end if;

    update public.order_fulfillment_events
    set status = 'completed', completed_at = now()
    where id = v_event.id and status = 'pending';
    v_processed := v_processed + 1;
  end loop;

  return v_processed;
end;
$$;

revoke all on function public.dispatch_paid_order_fulfillment_events(integer) from public, anon, authenticated;
grant execute on function public.dispatch_paid_order_fulfillment_events(integer) to service_role;

