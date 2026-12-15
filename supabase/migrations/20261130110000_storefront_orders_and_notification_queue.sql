-- Storefront order placement and order email queue.
-- Payment is intentionally not collected here. New orders remain unpaid.

-- Older staging baselines may have the notification queue without its idempotency key.
-- Keep this migration safe to apply to both fresh and previously initialized schemas.
alter table public.notification_queue
  add column if not exists dedupe_key text;

create unique index if not exists notification_queue_dedupe_key_uidx
  on public.notification_queue(dedupe_key)
  where dedupe_key is not null;

create or replace function public.place_storefront_order(
  p_store_slug text,
  p_customer jsonb,
  p_items jsonb,
  p_customer_note text default null
)
returns table(order_id uuid, order_number bigint, grand_total numeric)
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_store public.stores%rowtype;
  v_customer_id uuid;
  v_order_id uuid;
  v_order_number bigint;
  v_subtotal numeric(12,2) := 0;
  v_item jsonb;
  v_product public.products%rowtype;
  v_quantity integer;
  v_line_total numeric(12,2);
  v_email text;
begin
  if jsonb_typeof(p_customer) <> 'object'
     or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) < 1
     or jsonb_array_length(p_items) > 50 then
    raise exception 'Invalid checkout details.';
  end if;

  if (select count(distinct value->>'product_id') from jsonb_array_elements(p_items))
      <> jsonb_array_length(p_items) then
    raise exception 'Duplicate products in cart. Please refresh your shopping bag.';
  end if;

  v_email := lower(trim(coalesce(p_customer->>'email', '')));
  if v_email = '' or length(v_email) > 254
     or v_email !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' then
    raise exception 'Enter a valid email address.';
  end if;

  select * into v_store
  from public.stores
  where slug = p_store_slug and status = 'published'
  limit 1;
  if not found then raise exception 'This storefront is not available.'; end if;

  select id into v_customer_id
  from public.customers
  where store_id = v_store.id and lower(email) = v_email
  limit 1;

  if v_customer_id is null then
    insert into public.customers(store_id,email,first_name,last_name,phone)
    values (
      v_store.id, v_email,
      nullif(trim(p_customer->>'first_name'), ''),
      nullif(trim(p_customer->>'last_name'), ''),
      nullif(trim(p_customer->>'phone'), '')
    )
    returning id into v_customer_id;
  else
    update public.customers
    set first_name = coalesce(nullif(trim(p_customer->>'first_name'), ''), first_name),
        last_name = coalesce(nullif(trim(p_customer->>'last_name'), ''), last_name),
        phone = coalesce(nullif(trim(p_customer->>'phone'), ''), phone),
        updated_at = now()
    where id = v_customer_id;
  end if;

  for v_item in select value from jsonb_array_elements(p_items) loop
    if coalesce(v_item->>'product_id', '') !~* '^[0-9a-f-]{36}$' then
      raise exception 'Invalid product in cart.';
    end if;
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity < 1 or v_quantity > 99 then raise exception 'Invalid product quantity.'; end if;

    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid
      and store_id = v_store.id
      and status = 'published'
    for update;

    if not found then raise exception 'A product in your cart is no longer available.'; end if;
    if v_product.track_inventory and not v_product.allow_backorder
       and v_product.inventory_quantity < v_quantity then
      raise exception 'Insufficient stock for %.', v_product.name;
    end if;
    v_subtotal := v_subtotal + round(v_product.price * v_quantity, 2);
  end loop;

  insert into public.orders(
    store_id,customer_id,status,payment_status,currency,subtotal,
    discount_total,shipping_total,tax_total,grand_total,customer_email,customer_note
  )
  values (
    v_store.id,v_customer_id,'pending','unpaid',v_store.currency,v_subtotal,
    0,0,0,v_subtotal,v_email,nullif(trim(p_customer_note),'')
  )
  returning id, orders.order_number into v_order_id, v_order_number;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_quantity := (v_item->>'quantity')::integer;
    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid
      and store_id = v_store.id
      and status = 'published'
    for update;

    v_line_total := round(v_product.price * v_quantity, 2);
    insert into public.order_items(
      order_id,product_id,product_name,sku,quantity,unit_price,line_total,product_snapshot
    )
    values (
      v_order_id,v_product.id,v_product.name,v_product.sku,v_quantity,
      v_product.price,v_line_total,
      jsonb_build_object('slug',v_product.slug,'product_type',v_product.product_type,'category',v_product.category)
    );

    if v_product.track_inventory and not v_product.allow_backorder then
      update public.products
      set inventory_quantity = inventory_quantity - v_quantity
      where id = v_product.id;
    end if;
  end loop;

  return query select v_order_id, v_order_number, v_subtotal;
end;
$$;

revoke all on function public.place_storefront_order(text,jsonb,jsonb,text) from public, authenticated;
grant execute on function public.place_storefront_order(text,jsonb,jsonb,text) to anon, authenticated;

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
  select * into v_store from public.stores where id = new.store_id;
  if not found then return new; end if;

  select email into v_owner_email from auth.users where id = v_store.owner_user_id;

  v_payload := jsonb_build_object(
    'order_id',new.id,
    'order_number',new.order_number,
    'store_name',v_store.name,
    'customer_email',new.customer_email,
    'currency',new.currency,
    'grand_total',new.grand_total,
    'payment_status',new.payment_status
  );

  if new.customer_email is not null and length(trim(new.customer_email)) > 0 then
    insert into public.notification_queue(store_id,recipient,channel,template_key,payload,dedupe_key)
    values(new.store_id,new.customer_email,'email','order_received_customer',v_payload,'order:'||new.id::text||':customer')
    on conflict (dedupe_key) where dedupe_key is not null do nothing;
  end if;

  if v_owner_email is not null and length(trim(v_owner_email)) > 0 then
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
