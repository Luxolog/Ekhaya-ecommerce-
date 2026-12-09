-- Queue transactional customer emails and issue invoice snapshots on successful payment.
create or replace function public.capture_order_commerce_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_store public.stores%rowtype;
  v_customer public.customers%rowtype;
  v_items jsonb;
  v_customer_snapshot jsonb;
  v_seller_snapshot jsonb;
begin
  v_order := new;

  if tg_op = 'INSERT' then
    insert into public.order_status_history
      (store_id, order_id, previous_status, new_status, note)
    values
      (new.store_id, new.id, null, new.status, 'Order created');

    insert into public.notification_queue
      (store_id, recipient, channel, template_key, payload, dedupe_key)
    values
      (new.store_id, new.customer_email, 'email', 'order_received',
       jsonb_build_object('order_id', new.id, 'order_number', new.order_number),
       'order_received:' || new.id::text)
    on conflict (store_id, dedupe_key) where dedupe_key is not null do nothing;
  else
    if new.status is distinct from old.status then
      insert into public.order_status_history
        (store_id, order_id, previous_status, new_status, note)
      values
        (new.store_id, new.id, old.status, new.status, null);

      if new.status in ('processing','fulfilled','completed','cancelled','refunded') then
        insert into public.notification_queue
          (store_id, recipient, channel, template_key, payload, dedupe_key)
        values
          (new.store_id, new.customer_email, 'email', 'order_status_update',
           jsonb_build_object('order_id', new.id, 'order_number', new.order_number,
             'previous_status', old.status, 'new_status', new.status),
           'order_status:' || new.id::text || ':' || new.status)
        on conflict (store_id, dedupe_key) where dedupe_key is not null do nothing;
      end if;
    end if;
  end if;

  if new.payment_status = 'paid'
     and (tg_op = 'INSERT' or old.payment_status is distinct from 'paid') then
    select * into v_store from public.stores where id = new.store_id;
    select * into v_customer from public.customers where id = new.customer_id;
    select coalesce(jsonb_agg(jsonb_build_object(
      'product_name', oi.product_name,
      'sku', oi.sku,
      'quantity', oi.quantity,
      'unit_price', oi.unit_price,
      'line_total', oi.line_total,
      'product_snapshot', oi.product_snapshot
    ) order by oi.id), '[]'::jsonb)
    into v_items
    from public.order_items oi where oi.order_id = new.id;

    v_customer_snapshot := jsonb_build_object(
      'email', new.customer_email,
      'first_name', v_customer.first_name,
      'last_name', v_customer.last_name,
      'phone', v_customer.phone,
      'billing_address', new.billing_address,
      'shipping_address', new.shipping_address
    );

    v_seller_snapshot := jsonb_build_object(
      'business_name', v_store.name,
      'support_email', v_store.support_email,
      'support_phone', v_store.support_phone,
      'country_code', v_store.country_code,
      'currency', v_store.currency
    );

    insert into public.invoices
      (store_id, order_id, currency, subtotal, discount_total,
       shipping_total, tax_total, grand_total, seller_snapshot,
       customer_snapshot, line_items_snapshot)
    values
      (new.store_id, new.id, new.currency, new.subtotal, new.discount_total,
       new.shipping_total, new.tax_total, new.grand_total, v_seller_snapshot,
       v_customer_snapshot, v_items)
    on conflict (order_id) do nothing;

    insert into public.notification_queue
      (store_id, recipient, channel, template_key, payload, dedupe_key)
    values
      (new.store_id, new.customer_email, 'email', 'payment_confirmation',
       jsonb_build_object('order_id', new.id, 'order_number', new.order_number),
       'payment_confirmation:' || new.id::text)
    on conflict (store_id, dedupe_key) where dedupe_key is not null do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists capture_order_commerce_events on public.orders;
create trigger capture_order_commerce_events
after insert or update of status, payment_status on public.orders
for each row execute function public.capture_order_commerce_events();

revoke all on function public.capture_order_commerce_events() from public, anon, authenticated;

