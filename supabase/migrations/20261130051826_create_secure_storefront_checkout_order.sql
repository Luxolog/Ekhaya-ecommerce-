create or replace function public.create_storefront_order(
  p_store_slug text,
  p_customer jsonb,
  p_items jsonb,
  p_shipping_address jsonb default null,
  p_billing_address jsonb default null,
  p_customer_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_store public.stores%rowtype;
  v_customer_id uuid;
  v_order_id uuid;
  v_order_number bigint;
  v_currency text;
  v_subtotal numeric(12,2) := 0;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty integer;
  v_line numeric(12,2);
  v_email text;
  v_first text;
  v_last text;
  v_phone text;
  v_items_count integer := 0;
begin
  if jsonb_typeof(p_customer) <> 'object' or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 50 then
    raise exception 'Invalid checkout details';
  end if;

  v_email := lower(trim(coalesce(p_customer->>'email','')));
  v_first := nullif(trim(p_customer->>'first_name'),'');
  v_last := nullif(trim(p_customer->>'last_name'),'');
  v_phone := nullif(trim(p_customer->>'phone'),'');
  if v_email = '' or length(v_email) > 254 or v_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' then
    raise exception 'A valid email address is required';
  end if;
  if v_first is null or length(v_first) > 100 or (v_last is not null and length(v_last) > 100) then
    raise exception 'Customer first name is required';
  end if;
  if p_shipping_address is not null and jsonb_typeof(p_shipping_address) <> 'object' then
    raise exception 'Invalid shipping address';
  end if;
  if p_billing_address is not null and jsonb_typeof(p_billing_address) <> 'object' then
    raise exception 'Invalid billing address';
  end if;

  select * into v_store from public.stores
   where slug = p_store_slug and status = 'published'
   limit 1;
  if not found then raise exception 'This store is not available'; end if;
  v_currency := coalesce(nullif(trim(v_store.currency),''),'ZAR');

  insert into public.customers(store_id,email,first_name,last_name,phone)
  values(v_store.id,v_email,v_first,v_last,v_phone)
  on conflict(store_id,email) do update
    set first_name = excluded.first_name,
        last_name = excluded.last_name,
        phone = coalesce(excluded.phone, public.customers.phone),
        updated_at = now()
  returning id into v_customer_id;

  insert into public.orders(
    store_id,customer_id,order_number,status,payment_status,currency,
    subtotal,discount_total,shipping_total,tax_total,grand_total,
    customer_email,shipping_address,billing_address,customer_note
  ) values (
    v_store.id,v_customer_id,nextval('public.orders_order_number_seq'),
    'payment_pending','pending',v_currency,0,0,0,0,0,
    v_email,p_shipping_address,p_billing_address,left(p_customer_note,1000)
  )
  returning id,order_number into v_order_id,v_order_number;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    if coalesce(v_item->>'product_id','') !~* '^[0-9a-f-]{36}$' then
      raise exception 'Invalid product in cart';
    end if;
    v_qty := case when coalesce(v_item->>'quantity','') ~ '^[0-9]+$'
      then (v_item->>'quantity')::integer else 0 end;
    if v_qty < 1 or v_qty > 99 then raise exception 'Invalid item quantity'; end if;

    select * into v_product from public.products
      where id = (v_item->>'product_id')::uuid
        and store_id = v_store.id and status = 'published'
      for share;
    if not found then raise exception 'A product in your cart is no longer available'; end if;
    if v_product.track_inventory and not v_product.allow_backorder and v_product.inventory_quantity < v_qty then
      raise exception 'Insufficient stock for %', v_product.name;
    end if;

    v_line := round(v_product.price * v_qty,2);
    v_subtotal := v_subtotal + v_line;
    insert into public.order_items(order_id,product_id,product_name,sku,quantity,unit_price,line_total,product_snapshot)
    values(v_order_id,v_product.id,v_product.name,v_product.sku,v_qty,v_product.price,v_line,
      jsonb_build_object('name',v_product.name,'sku',v_product.sku,'product_type',v_product.product_type));
    v_items_count := v_items_count + 1;
  end loop;

  if v_items_count = 0 then raise exception 'Your cart is empty'; end if;
  update public.orders set subtotal=v_subtotal,grand_total=v_subtotal,updated_at=now()
   where id=v_order_id;

  return jsonb_build_object(
    'order_id',v_order_id,'order_number',v_order_number,
    'currency',v_currency,'subtotal',v_subtotal,'grand_total',v_subtotal,
    'payment_status','pending','status','payment_pending'
  );
end;
$$;

revoke all on function public.create_storefront_order(text,jsonb,jsonb,jsonb,jsonb,text) from public;
grant execute on function public.create_storefront_order(text,jsonb,jsonb,jsonb,jsonb,text) to anon, authenticated;
