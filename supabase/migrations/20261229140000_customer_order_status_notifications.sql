-- Queue customer email updates whenever the merchant changes an order's fulfilment status.
create or replace function private.queue_order_status_notification()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_store public.stores%rowtype;
  v_payload jsonb;
begin
  if new.status is not distinct from old.status
     and new.courier_name is not distinct from old.courier_name
     and new.tracking_number is not distinct from old.tracking_number
     and new.tracking_url is not distinct from old.tracking_url then
    return new;
  end if;

  if new.customer_email is null or length(trim(new.customer_email)) = 0 then
    return new;
  end if;

  select * into v_store from public.stores where id = new.store_id;
  if not found then return new; end if;

  v_payload := jsonb_build_object(
    'order_id', new.id,
    'order_number', new.order_number,
    'store_name', v_store.name,
    'customer_email', new.customer_email,
    'currency', new.currency,
    'grand_total', new.grand_total,
    'payment_status', new.payment_status,
    'status', new.status,
    'courier_name', new.courier_name,
    'tracking_number', new.tracking_number,
    'tracking_url', new.tracking_url,
    'tracking_page', '/order-tracking'
  );

  insert into public.notification_queue(store_id, recipient, channel, template_key, payload, dedupe_key)
  values (
    new.store_id,
    new.customer_email,
    'email',
    'order_status_customer',
    v_payload,
    'order:' || new.id::text || ':status:' || new.status || ':tracking:' ||
      md5(coalesce(new.courier_name,'') || '|' || coalesce(new.tracking_number,'') || '|' || coalesce(new.tracking_url,''))
  )
  on conflict (dedupe_key) where dedupe_key is not null do nothing;

  return new;
end;
$$;

drop trigger if exists queue_order_status_notification_after_update on public.orders;
create trigger queue_order_status_notification_after_update
after update of status, courier_name, tracking_number, tracking_url on public.orders
for each row execute function private.queue_order_status_notification();
