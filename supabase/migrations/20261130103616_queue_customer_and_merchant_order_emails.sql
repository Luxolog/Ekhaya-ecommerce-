create unique index if not exists notification_queue_dedupe_key_uidx on public.notification_queue(dedupe_key) where dedupe_key is not null;

create or replace function private.queue_order_notifications()
returns trigger
language plpgsql
security definer
set search_path = public, auth, private
as $$
declare
  v_store public.stores%rowtype;
  v_owner_email text;
  v_payload jsonb;
begin
  select * into v_store from public.stores where id=new.store_id;
  if not found then return new; end if;
  select email into v_owner_email from auth.users where id=v_store.owner_user_id;

  v_payload:=jsonb_build_object(
    'order_id',new.id,
    'order_number',new.order_number,
    'store_name',v_store.name,
    'customer_email',new.customer_email,
    'currency',new.currency,
    'grand_total',new.grand_total,
    'payment_status',new.payment_status
  );

  if new.customer_email is not null and length(trim(new.customer_email))>0 then
    insert into public.notification_queue(store_id,recipient,channel,template_key,payload,dedupe_key)
    values(new.store_id,new.customer_email,'email','order_received_customer',v_payload,'order:'||new.id::text||':customer')
    on conflict (dedupe_key) where dedupe_key is not null do nothing;
  end if;

  if v_owner_email is not null and length(trim(v_owner_email))>0 then
    insert into public.notification_queue(store_id,recipient,channel,template_key,payload,dedupe_key)
    values(new.store_id,v_owner_email,'email','new_order_merchant',v_payload,'order:'||new.id::text||':merchant')
    on conflict (dedupe_key) where dedupe_key is not null do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists queue_order_notifications_after_insert on public.orders;
create trigger queue_order_notifications_after_insert
after insert on public.orders
for each row execute function private.queue_order_notifications();
