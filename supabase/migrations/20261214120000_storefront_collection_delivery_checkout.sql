-- Public checkout reads only the merchant's public delivery settings.

-- notification_queue uses the shared updated_at trigger; ensure the column exists
-- before the checkout wrapper updates queued totals after order creation.
alter table public.notification_queue
  add column if not exists updated_at timestamptz not null default now();
create or replace function public.get_public_store_shipping_settings(p_store_slug text)
returns jsonb
language sql
stable
security definer
set search_path=public
as $$
  select coalesce(
    jsonb_build_object(
      'enabled', coalesce((s.settings->'shipping'->>'enabled')::boolean, false),
      'method', coalesce(s.settings->'shipping'->>'method', 'quote'),
      'fee', coalesce((s.settings->'shipping'->>'fee')::numeric, 0),
      'free_threshold', case when nullif(s.settings->'shipping'->>'free_threshold','') is null then null else (s.settings->'shipping'->>'free_threshold')::numeric end,
      'delivery_name', coalesce(s.settings->'shipping'->>'delivery_name', 'Delivery'),
      'notes', coalesce(s.settings->'shipping'->>'notes', '')
    ),
    '{"enabled":false,"method":"quote","fee":0,"free_threshold":null,"delivery_name":"Delivery","notes":""}'::jsonb
  )
  from public.stores s
  where s.slug=p_store_slug and s.status='published'
  limit 1;
$$;
revoke all on function public.get_public_store_shipping_settings(text) from public;
grant execute on function public.get_public_store_shipping_settings(text) to anon, authenticated;

-- Keep the existing order-placement routine as the source of product, inventory,
-- customer and notification handling; apply merchant shipping server-side.
create or replace function public.place_storefront_order(
  p_store_slug text,
  p_customer jsonb,
  p_items jsonb,
  p_customer_note text,
  p_shipping_address jsonb,
  p_fulfillment_method text
)
returns table(order_id uuid, order_number bigint, grand_total numeric, shipping_total numeric)
language plpgsql
security definer
set search_path=public
as $$
declare
  v_order record;
  v_store public.stores%rowtype;
  v_shipping jsonb;
  v_fee numeric(12,2) := 0;
  v_subtotal numeric(12,2);
begin
  if p_fulfillment_method is null or p_fulfillment_method not in ('collection','delivery') then
    raise exception 'Choose collection or delivery.';
  end if;
  if p_fulfillment_method='delivery' then
    if p_shipping_address is null
       or length(trim(coalesce(p_shipping_address->>'address_line1','')))<3
       or length(trim(coalesce(p_shipping_address->>'city','')))<2
       or length(trim(coalesce(p_shipping_address->>'province','')))<2
       or length(trim(coalesce(p_shipping_address->>'postal_code','')))<3
       or length(trim(coalesce(p_shipping_address->>'country','')))<2 then
      raise exception 'Complete the required delivery address fields.';
    end if;
  end if;

  select * into v_store from public.stores
  where slug=p_store_slug and status='published' limit 1;
  if not found then raise exception 'This storefront is not available.'; end if;

  v_shipping := coalesce(v_store.settings->'shipping','{}'::jsonb);
  if p_fulfillment_method='delivery' then
    if not coalesce((v_shipping->>'enabled')::boolean,false) then
      raise exception 'Delivery is not enabled for this store. Choose collection instead.';
    end if;
    if coalesce(v_shipping->>'method','quote') <> 'flat_rate' then
      raise exception 'This store requires customers to request a delivery quote. Choose collection or contact the merchant.';
    end if;
    v_fee := greatest(0,coalesce((v_shipping->>'fee')::numeric,0));
  end if;

  select * into v_order from public.place_storefront_order(
    p_store_slug,p_customer,p_items,p_customer_note,
    case when p_fulfillment_method='delivery' then p_shipping_address else null end
  );
  v_subtotal := v_order.grand_total;

  if p_fulfillment_method='delivery'
     and nullif(v_shipping->>'free_threshold','') is not null
     and v_subtotal >= (v_shipping->>'free_threshold')::numeric then
    v_fee := 0;
  end if;

  update public.orders
  set shipping_total=v_fee,
      grand_total=v_subtotal+v_fee,
      shipping_address=case
        when p_fulfillment_method='delivery'
          then coalesce(p_shipping_address,'{}'::jsonb)||jsonb_build_object('fulfillment_method','delivery')
        else jsonb_build_object('fulfillment_method','collection')
      end
  where id=v_order.order_id;

  -- The AFTER INSERT trigger queued both customer and merchant emails earlier in
  -- this same transaction. Keep their payload totals consistent with the final
  -- persisted order before the transaction becomes visible to queue workers.
  update public.notification_queue
  set payload=jsonb_set(payload,'{grand_total}',to_jsonb(v_subtotal+v_fee),true)
  where payload->>'order_id'=v_order.order_id::text
    and template_key in ('order_received_customer','new_order_merchant');

  return query select v_order.order_id,v_order.order_number,v_subtotal+v_fee,v_fee;
end;
$$;
revoke all on function public.place_storefront_order(text,jsonb,jsonb,text,jsonb,text) from public,authenticated;
grant execute on function public.place_storefront_order(text,jsonb,jsonb,text,jsonb,text) to anon,authenticated;
