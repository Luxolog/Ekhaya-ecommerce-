-- Calculate delivery fees inside the authoritative order-placement transaction.
-- Public storefronts can read only the published store's delivery configuration.
-- Merchant-confirmed quotes remain offline until a separate quote-acceptance flow exists.

drop function if exists public.place_storefront_order(text,jsonb,jsonb,text,jsonb);

create or replace function public.place_storefront_order(
  p_store_slug text,
  p_customer jsonb,
  p_items jsonb,
  p_customer_note text default null,
  p_shipping_address jsonb default null
)
returns table(
  order_id uuid,
  order_number bigint,
  grand_total numeric,
  shipping_total numeric,
  subtotal numeric
)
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
  v_shipping_total numeric(12,2) := 0;
  v_grand_total numeric(12,2) := 0;
  v_shipping jsonb;
  v_shipping_enabled boolean := false;
  v_shipping_method text := 'free_shipping';
  v_shipping_fee numeric(12,2) := 0;
  v_free_threshold numeric(12,2);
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

  if p_shipping_address is null
     or jsonb_typeof(p_shipping_address) <> 'object'
     or length(trim(coalesce(p_shipping_address->>'address_line1', ''))) < 3
     or length(trim(coalesce(p_shipping_address->>'city', ''))) < 2
     or length(trim(coalesce(p_shipping_address->>'postal_code', ''))) < 3
     or length(trim(coalesce(p_shipping_address->>'country', ''))) < 2 then
    raise exception 'Complete the required delivery address fields.';
  end if;

  select * into v_store
  from public.stores
  where slug = p_store_slug and status = 'published'
  limit 1;
  if not found then raise exception 'This storefront is not available.'; end if;

  v_shipping := coalesce(v_store.settings->'shipping', '{}'::jsonb);
  v_shipping_enabled := coalesce((v_shipping->>'enabled')::boolean, false);
  v_shipping_method := coalesce(v_shipping->>'method', 'free_shipping');

  if v_shipping_enabled and v_shipping_method = 'quote' then
    raise exception 'This store requires a delivery quote. Please contact the merchant before placing your order.';
  end if;

  if v_shipping_enabled and v_shipping_method not in ('flat_rate','free_shipping') then
    raise exception 'The store delivery configuration is invalid. Please contact the merchant.';
  end if;

  if v_shipping_enabled and v_shipping_method = 'flat_rate' then
    begin
      v_shipping_fee := coalesce((v_shipping->>'fee')::numeric, 0);
      v_free_threshold := nullif(v_shipping->>'free_threshold','')::numeric;
    exception when invalid_text_representation or numeric_value_out_of_range then
      raise exception 'The store delivery configuration is invalid. Please contact the merchant.';
    end;
    if v_shipping_fee < 0 or v_shipping_fee > 100000
       or (v_free_threshold is not null and (v_free_threshold < 0 or v_free_threshold > 1000000)) then
      raise exception 'The store delivery configuration is invalid. Please contact the merchant.';
    end if;
  end if;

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

  -- Lock and price every product from the database, never from browser values.
  for v_item in select value from jsonb_array_elements(p_items) loop
    if coalesce(v_item->>'product_id', '') !~* '^[0-9a-f-]{36}$' then
      raise exception 'Invalid product in cart.';
    end if;
    begin
      v_quantity := (v_item->>'quantity')::integer;
    exception when invalid_text_representation or numeric_value_out_of_range then
      raise exception 'Invalid product quantity.';
    end;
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

  if v_shipping_enabled and v_shipping_method = 'flat_rate' then
    if v_free_threshold is null or v_subtotal < v_free_threshold then
      v_shipping_total := v_shipping_fee;
    end if;
  end if;

  v_grand_total := round(v_subtotal + v_shipping_total, 2);

  insert into public.orders(
    store_id,customer_id,status,payment_status,currency,subtotal,
    discount_total,shipping_total,tax_total,grand_total,customer_email,
    customer_note,shipping_address
  )
  values (
    v_store.id,v_customer_id,'pending','unpaid',v_store.currency,v_subtotal,
    0,v_shipping_total,0,v_grand_total,v_email,
    nullif(trim(p_customer_note),''),p_shipping_address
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

  return query select v_order_id, v_order_number, v_grand_total, v_shipping_total, v_subtotal;
end;
$$;

revoke all on function public.place_storefront_order(text,jsonb,jsonb,text,jsonb) from public, authenticated;
grant execute on function public.place_storefront_order(text,jsonb,jsonb,text,jsonb) to anon, authenticated;

-- Expose only the delivery fields required by the public checkout screen.
-- The underlying stores.settings JSON remains private.
create or replace view public.storefront_shipping_settings as
select
  s.id as store_id,
  coalesce((s.settings #>> '{shipping,enabled}')::boolean, false) as enabled,
  coalesce(s.settings #>> '{shipping,method}', 'free_shipping') as method,
  coalesce((s.settings #>> '{shipping,fee}')::numeric, 0) as fee,
  nullif(s.settings #>> '{shipping,free_threshold}', '')::numeric as free_threshold,
  coalesce(s.settings #>> '{shipping,delivery_name}', 'Delivery') as delivery_name,
  coalesce(s.settings #>> '{shipping,notes}', '') as notes
from public.stores s
where s.status = 'published';

grant select on public.storefront_shipping_settings to anon, authenticated;
