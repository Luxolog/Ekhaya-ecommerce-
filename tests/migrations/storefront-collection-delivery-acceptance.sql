\set ON_ERROR_STOP on
DO $$
DECLARE
  v_owner uuid := '11111111-1111-4111-8111-111111111111';
  v_store uuid;
  v_product uuid;
  v_result record;
  v_address jsonb := '{"address_line1":"12 Main Road","city":"Pretoria","province":"Gauteng","postal_code":"0001","country":"South Africa"}'::jsonb;
  v_customer jsonb := '{"email":"buyer@example.co.za","first_name":"Test","last_name":"Buyer","phone":"+27123456789"}'::jsonb;
  v_items jsonb;
  v_order_id uuid;
  v_count integer;
BEGIN
  INSERT INTO auth.users(id,email,email_confirmed_at)
  VALUES(v_owner,'merchant@example.co.za',now());

  INSERT INTO public.stores(owner_user_id,name,slug,status,settings)
  VALUES(v_owner,'Checkout Acceptance','checkout-acceptance','published',
    '{"shipping":{"enabled":true,"method":"flat_rate","fee":75,"free_threshold":500}}'::jsonb)
  RETURNING id INTO v_store;

  INSERT INTO public.products(store_id,name,slug,product_type,status,price,track_inventory,inventory_quantity,allow_backorder)
  VALUES(v_store,'Test item','test-item','physical','published',250,false,0,false)
  RETURNING id INTO v_product;

  v_items := jsonb_build_array(jsonb_build_object('product_id',v_product::text,'quantity',1));

  -- Public settings expose the merchant's configured flat fee.
  IF (public.get_public_store_shipping_settings('checkout-acceptance')->>'fee')::numeric <> 75 THEN
    RAISE EXCEPTION 'Public shipping settings did not return configured fee';
  END IF;

  -- Collection never charges delivery.
  SELECT * INTO v_result FROM public.place_storefront_order(
    'checkout-acceptance',v_customer,v_items,NULL,NULL,'collection'
  );
  IF v_result.shipping_total <> 0 OR v_result.grand_total <> 250 THEN
    RAISE EXCEPTION 'Collection total incorrect: fee %, total %',v_result.shipping_total,v_result.grand_total;
  END IF;
  v_order_id := v_result.order_id;
  IF (SELECT shipping_address->>'fulfillment_method' FROM public.orders WHERE id=v_order_id) <> 'collection' THEN
    RAISE EXCEPTION 'Collection fulfillment method was not persisted';
  END IF;

  -- Delivery adds the configured flat fee and requires a complete address.
  SELECT * INTO v_result FROM public.place_storefront_order(
    'checkout-acceptance',v_customer,v_items,NULL,v_address,'delivery'
  );
  IF v_result.shipping_total <> 75 OR v_result.grand_total <> 325 THEN
    RAISE EXCEPTION 'Delivery total incorrect: fee %, total %',v_result.shipping_total,v_result.grand_total;
  END IF;
  v_order_id := v_result.order_id;
  IF (SELECT shipping_address->>'fulfillment_method' FROM public.orders WHERE id=v_order_id) <> 'delivery' THEN
    RAISE EXCEPTION 'Delivery fulfillment method was not persisted';
  END IF;

  -- Free-shipping threshold is based on the order subtotal.
  v_items := jsonb_build_array(jsonb_build_object('product_id',v_product::text,'quantity',2));
  SELECT * INTO v_result FROM public.place_storefront_order(
    'checkout-acceptance',v_customer,v_items,NULL,v_address,'delivery'
  );
  IF v_result.shipping_total <> 0 OR v_result.grand_total <> 500 THEN
    RAISE EXCEPTION 'Free-shipping threshold incorrect: fee %, total %',v_result.shipping_total,v_result.grand_total;
  END IF;

  -- Notification payloads must contain the final persisted total, including shipping.
  SELECT count(*) INTO v_count
  FROM public.notification_queue q
  JOIN public.orders o ON q.payload->>'order_id'=o.id::text
  WHERE o.store_id=v_store
    AND q.template_key IN ('order_received_customer','new_order_merchant')
    AND (q.payload->>'grand_total')::numeric <> o.grand_total;
  IF v_count <> 0 THEN RAISE EXCEPTION 'Notification payload total differs from final order total'; END IF;

  -- Required delivery fields are validated in the database, not only in the browser.
  BEGIN
    PERFORM * FROM public.place_storefront_order(
      'checkout-acceptance',v_customer,
      jsonb_build_array(jsonb_build_object('product_id',v_product::text,'quantity',1)),
      NULL,'{"address_line1":"12 Main Road","city":"Pretoria","postal_code":"0001","country":"South Africa"}'::jsonb,'delivery'
    );
    RAISE EXCEPTION 'Delivery accepted without province';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM='Delivery accepted without province' THEN RAISE; END IF;
  END;

  -- Quote-only delivery must not be accepted as free delivery through direct RPC calls.
  UPDATE public.stores SET settings='{"shipping":{"enabled":true,"method":"quote","fee":0}}'::jsonb WHERE id=v_store;
  BEGIN
    PERFORM * FROM public.place_storefront_order('checkout-acceptance',v_customer,
      jsonb_build_array(jsonb_build_object('product_id',v_product::text,'quantity',1)),NULL,v_address,'delivery');
    RAISE EXCEPTION 'Quote-only delivery unexpectedly accepted';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM='Quote-only delivery unexpectedly accepted' THEN RAISE; END IF;
  END;

  -- Disabled delivery must not be accepted either.
  UPDATE public.stores SET settings='{"shipping":{"enabled":false,"method":"flat_rate","fee":75}}'::jsonb WHERE id=v_store;
  BEGIN
    PERFORM * FROM public.place_storefront_order('checkout-acceptance',v_customer,
      jsonb_build_array(jsonb_build_object('product_id',v_product::text,'quantity',1)),NULL,v_address,'delivery');
    RAISE EXCEPTION 'Disabled delivery unexpectedly accepted';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM='Disabled delivery unexpectedly accepted' THEN RAISE; END IF;
  END;

  -- Invalid fulfillment values must be rejected.
  BEGIN
    PERFORM * FROM public.place_storefront_order('checkout-acceptance',v_customer,
      jsonb_build_array(jsonb_build_object('product_id',v_product::text,'quantity',1)),NULL,NULL,'pickup');
    RAISE EXCEPTION 'Invalid fulfillment method unexpectedly accepted';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM='Invalid fulfillment method unexpectedly accepted' THEN RAISE; END IF;
  END;
END $$;
