-- Free-plan onboarding regression tests. Run only against the disposable local CI database.
begin;

do $$
declare
  v_owner uuid := 'f1000000-0000-4000-8000-000000000001';
  v_unverified uuid := 'f1000000-0000-4000-8000-000000000002';
  v_store public.stores%rowtype;
  v_second_store public.stores%rowtype;
  v_count integer;
  v_enquiry_id uuid;
  v_orders_before integer;
  v_payments_before integer;
  i integer;
begin
  insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values (v_owner, 'authenticated', 'authenticated', 'free-plan-ci@example.invalid', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now());

  perform set_config('request.jwt.claim.sub', v_owner::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub',v_owner,'role','authenticated','email','free-plan-ci@example.invalid','email_confirmed_at',now())::text, true);

  select count(*) into v_count from public.plans
  where (code='free' and monthly_price_zar=0 and max_stores=1 and max_products=5 and max_product_images=2)
     or (code='growth' and monthly_price_zar=89 and max_stores=1 and max_products=30 and max_product_images=8)
     or (code='business' and monthly_price_zar=149 and max_stores=1 and max_products=100 and max_product_images=10)
     or (code='scale' and monthly_price_zar=199 and max_stores=3 and max_products=500 and max_product_images=10);
  if v_count <> 4 then raise exception 'Approved four-plan pricing or quota matrix is incorrect.'; end if;

  v_store := public.create_store_for_current_user('Free Plan Test Store','free-plan-test-store','CI onboarding');
  if v_store.id is null then raise exception 'Free merchant could not create a store.'; end if;

  -- New signups must receive Free, and unverified accounts must not create stores.
  insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values (v_unverified, 'authenticated', 'authenticated', 'unverified-free-ci@example.invalid', '', null, '{}'::jsonb, '{}'::jsonb, now(), now());
  perform set_config('request.jwt.claim.sub', v_unverified::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub',v_unverified,'role','authenticated','email','unverified-free-ci@example.invalid')::text, true);
  begin
    perform public.create_store_for_current_user('Unverified Store','unverified-free-store','Should be blocked');
    raise exception 'Unverified email was allowed to create a store.';
  exception when others then
    if sqlerrm = 'Unverified email was allowed to create a store.' then raise; end if;
    if sqlerrm not like '%Verify your email address before creating a store%' then raise; end if;
  end;
  perform set_config('request.jwt.claim.sub', v_owner::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub',v_owner,'role','authenticated','email','free-plan-ci@example.invalid','email_confirmed_at',now())::text, true);

  if not exists (select 1 from public.store_subscriptions where user_id=v_owner and plan_code='free' and status='active') then
    raise exception 'Free subscription entitlement was not assigned automatically.';
  end if;

  for i in 1..5 loop
    insert into public.products (store_id,name,slug,status,price)
    values (v_store.id,'Free product '||i,'free-product-'||i,'draft',10);
  end loop;

  begin
    insert into public.products (store_id,name,slug,status,price)
    values (v_store.id,'Sixth product','free-product-six','draft',10);
    raise exception 'Free plan incorrectly allowed a sixth product.';
  exception when others then
    if sqlerrm = 'Free plan incorrectly allowed a sixth product.' then raise; end if;
    if sqlerrm not like '%allows up to 5 products%' then raise; end if;
  end;

  -- Free permits two images per product; the third must be rejected by the database guard.
  insert into public.product_images(product_id,store_id,storage_path,position)
  select id,v_store.id,'ci/free-image-1.webp',1 from public.products
  where store_id=v_store.id and slug='free-product-1';
  insert into public.product_images(product_id,store_id,storage_path,position)
  select id,v_store.id,'ci/free-image-2.webp',2 from public.products
  where store_id=v_store.id and slug='free-product-1';
  begin
    insert into public.product_images(product_id,store_id,storage_path,position)
    select id,v_store.id,'ci/free-image-3.webp',3 from public.products
    where store_id=v_store.id and slug='free-product-1';
    raise exception 'Free plan incorrectly allowed a third product image.';
  exception when others then
    if sqlerrm = 'Free plan incorrectly allowed a third product image.' then raise; end if;
    if sqlerrm not like '%allows up to 2 images per product%' then raise; end if;
  end;

  begin
    perform public.create_store_for_current_user('Second Store','free-plan-second-store',null);
    raise exception 'Free plan incorrectly allowed a second store.';
  exception when others then
    if sqlerrm = 'Free plan incorrectly allowed a second store.' then raise; end if;
    if sqlerrm not like '%store limit has been reached%' then raise; end if;
  end;

  -- Free storefronts may collect enquiries, but cannot create paid orders or checkout tokens.
  update public.stores set status='published' where id=v_store.id;
  update public.products set status='published',track_inventory=true,inventory_quantity=7
  where store_id=v_store.id and slug='free-product-1';

  if public.get_storefront_plan('free-plan-test-store') <> 'free' then
    raise exception 'Published Free storefront plan lookup returned the wrong plan.';
  end if;

  -- A Free customer can submit an enquiry. It must not create an order/payment or alter stock.
  select count(*) into v_orders_before from public.orders where store_id=v_store.id;
  select count(*) into v_payments_before from public.payment_transactions where store_id=v_store.id;
  for i in 1..5 loop
    select enquiry_id into v_enquiry_id
    from public.submit_storefront_enquiry(
      'free-plan-test-store',
      jsonb_build_object('first_name','Enquiry','last_name','Customer','email','enquiry-buyer@example.invalid','phone','0123456789'),
      jsonb_build_array(jsonb_build_object('product_id',(select id from public.products where store_id=v_store.id and slug='free-product-1'),'quantity',2)),
      'Please confirm availability.'
    );
    if v_enquiry_id is null then raise exception 'Free storefront enquiry did not return an enquiry ID.'; end if;
  end loop;
  if (select count(*) from public.store_enquiries where store_id=v_store.id and customer_email='enquiry-buyer@example.invalid') <> 5 then
    raise exception 'Free storefront enquiry records were not persisted.';
  end if;
  if (select count(*) from public.orders where store_id=v_store.id) <> v_orders_before
    or (select count(*) from public.payment_transactions where store_id=v_store.id) <> v_payments_before then
    raise exception 'Free enquiry submission created an order or payment transaction.';
  end if;
  if (select inventory_quantity from public.products where store_id=v_store.id and slug='free-product-1') <> 7 then
    raise exception 'Free enquiry submission changed inventory.';
  end if;
  begin
    perform * from public.submit_storefront_enquiry(
      'free-plan-test-store',
      jsonb_build_object('first_name','Enquiry','last_name','Customer','email','enquiry-buyer@example.invalid'),
      jsonb_build_array(jsonb_build_object('product_id',(select id from public.products where store_id=v_store.id and slug='free-product-1'),'quantity',1)),
      null
    );
    raise exception 'Free enquiry rate limit did not reject the sixth submission.';
  exception when others then
    if sqlerrm = 'Free enquiry rate limit did not reject the sixth submission.' then raise; end if;
    if sqlerrm not like '%Too many enquiries%' then raise; end if;
  end;

  begin
    perform * from public.place_storefront_order_with_checkout_token(
      'free-plan-test-store',
      jsonb_build_object('first_name','Test','last_name','Customer','email','buyer@example.invalid'),
      jsonb_build_array(jsonb_build_object('product_id',(select id from public.products where store_id=v_store.id and slug='free-product-1'),'quantity',1)),
      null,
      null,
      repeat('a',64)
    );
    raise exception 'Free plan incorrectly created an online checkout order.';
  exception when others then
    if sqlerrm = 'Free plan incorrectly created an online checkout order.' then raise; end if;
    if sqlerrm not like '%Online checkout is available only on an active paid plan%' then raise; end if;
  end;

  if exists (select 1 from public.orders where store_id=v_store.id) then
    raise exception 'Rejected Free checkout left an order behind.';
  end if;
  if (select inventory_quantity from public.products where store_id=v_store.id and slug='free-product-1') <> 7 then
    raise exception 'Rejected Free checkout changed inventory.';
  end if;

  -- A paid plan is allowed to issue the checkout capability.
  update public.store_subscriptions set plan_code='growth'
  where user_id=v_owner and status='active';
  if public.get_storefront_plan('free-plan-test-store') <> 'growth' then
    raise exception 'Paid storefront plan lookup returned the wrong plan.';
  end if;
  declare
    v_paid_order uuid;
  begin
    select order_id into v_paid_order
    from public.place_storefront_order_with_checkout_token(
      'free-plan-test-store',
      jsonb_build_object('first_name','Test','last_name','Customer','email','buyer@example.invalid'),
      jsonb_build_array(jsonb_build_object('product_id',(select id from public.products where store_id=v_store.id and slug='free-product-1'),'quantity',1)),
      null,
      null,
      repeat('b',64)
    );
    if v_paid_order is null then raise exception 'Paid plan failed to create a checkout order.'; end if;
    delete from public.orders where id=v_paid_order;
  end;

  -- Growth supports online checkout and custom domains; Free remains restricted.
  update public.store_subscriptions set plan_code='free'
  where user_id=v_owner and status='active';
  begin
    insert into public.store_domains(store_id,domain,verification_status,ssl_status)
    values(v_store.id,'free-plan-test.example','verified','pending');
    raise exception 'Free plan unexpectedly accepted a custom domain.';
  exception when insufficient_privilege then
    null;
  end;

  update public.store_subscriptions set plan_code='growth'
  where user_id=v_owner and status='active';
  insert into public.store_domains(store_id,domain,verification_status,ssl_status)
  values(v_store.id,'growth-plan-test.example','verified','pending');

  -- Business also includes custom domains; a verified DNS record alone must still not route before SSL.
  update public.store_subscriptions set plan_code='business'
  where user_id=v_owner and status='active';
  insert into public.store_domains(store_id,domain,verification_status,ssl_status)
  values(v_store.id,'business-plan-test.example','verified','pending');
  if public.resolve_store_domain('business-plan-test.example') is not null then
    raise exception 'Custom domain routed before SSL became active.';
  end if;
  -- SSL becoming active is still insufficient until the domain is explicitly activated.
  update public.store_domains set ssl_status='active' where store_id=v_store.id and domain='business-plan-test.example';
  if public.resolve_store_domain('business-plan-test.example') is not null then
    raise exception 'Custom domain routed before explicit domain activation.';
  end if;
  update public.store_domains set verification_status='active'
  where store_id=v_store.id and domain='business-plan-test.example';
  if public.resolve_store_domain('business-plan-test.example') is distinct from 'free-plan-test-store' then
    raise exception 'Custom domain did not resolve after verification and SSL became active.';
  end if;
  if has_function_privilege('anon','public.get_storefront_shipping_settings()','EXECUTE')
     or has_function_privilege('authenticated','public.get_storefront_shipping_settings()','EXECUTE') then
    raise exception 'Legacy unscoped shipping RPC is still publicly executable.';
  end if;

  if has_table_privilege('anon','public.store_enquiries','INSERT')
     or has_table_privilege('authenticated','public.store_enquiries','INSERT') then
    raise exception 'Direct store_enquiries inserts remain available outside the rate-limited RPC.';
  end if;

  -- Scale permits additional stores; a later downgrade must suspend them without losing their previous status.
  update public.store_subscriptions set plan_code='scale'
  where user_id=v_owner and status='active';
  v_second_store := public.create_store_for_current_user('Scale Plan Second Store','scale-plan-second-store','Created under Scale.');
  if v_second_store.id is null then raise exception 'Scale plan could not create its additional store.'; end if;
  -- now() is transaction-stable in this regression test; force a later timestamp to test oldest-store retention.
  update public.stores set created_at = now() + interval '1 second' where id = v_second_store.id;

  -- iKhokha confirmation must atomically replace the previous plan and bind to the database price.
  declare
    v_new_subscription uuid;
    v_payment_id uuid;
    v_result jsonb;
  begin
    insert into public.products(store_id,name,slug,status,price)
    values(v_store.id,'Paid-only sixth product','paid-only-sixth-product','published',15);
    -- now() is transaction-stable; ensure this row sorts after the five Free-plan products.
    update public.products set created_at = now() + interval '2 seconds'
    where store_id=v_store.id and slug='paid-only-sixth-product';

    insert into public.store_subscriptions(user_id,plan_code,status,billing_provider)
    values(v_owner,'business','pending','ikhokha')
    returning id into v_new_subscription;

    insert into public.platform_subscription_payments(
      subscription_id,user_id,provider,amount,currency,status,provider_transaction_id,provider_payload
    ) values(
      v_new_subscription,v_owner,'ikhokha',149,'ZAR','pending','ci-paylink-business-1',
      jsonb_build_object('paylinkID','ci-paylink-business-1')
    ) returning id into v_payment_id;

    if not public.confirm_platform_subscription_ikhokha(
      v_payment_id,'ci-paylink-business-1',149,jsonb_build_object('status','SUCCESS')
    ) then raise exception 'Valid iKhokha payment did not activate the paid plan.'; end if;

    if not public.confirm_platform_subscription_ikhokha(
      v_payment_id,'ci-paylink-business-1',149,jsonb_build_object('status','SUCCESS')
    ) then raise exception 'Duplicate iKhokha confirmation was not idempotent.'; end if;

    if (select status from public.store_subscriptions where id=v_new_subscription) <> 'active' then
      raise exception 'iKhokha confirmation did not activate the target subscription.';
    end if;
    if public.get_storefront_plan('free-plan-test-store') <> 'business' then
      raise exception 'Business plan was not selected after iKhokha confirmation.';
    end if;
    if not exists(
      select 1 from public.stores
      where id=v_second_store.id and status='suspended'
        and coalesce(settings->>'plan_locked','false')='true'
    ) then raise exception 'Store above the Business plan limit was not suspended.'; end if;
    if exists(select 1 from public.store_subscriptions where user_id=v_owner and id<>v_new_subscription and status in ('active','trialing')) then
      raise exception 'iKhokha confirmation left an older plan active.';
    end if;

    update public.store_subscriptions
    set current_period_end=now()-interval '1 minute'
    where id=v_new_subscription;

    v_result := public.process_expired_platform_subscriptions();
    if (select status from public.store_subscriptions where id=v_new_subscription) <> 'expired' then
      raise exception 'Expired paid subscription was not processed.';
    end if;
    if not exists(select 1 from public.store_subscriptions where user_id=v_owner and plan_code='free' and status='active') then
      raise exception 'Free subscription was not restored after paid-plan expiry.';
    end if;
    if public.get_storefront_plan('free-plan-test-store') <> 'free' then
      raise exception 'Expired paid plan did not fall back to Free.';
    end if;
    if not exists(
      select 1 from public.products
      where store_id=v_store.id and slug='paid-only-sixth-product'
        and status='draft' and coalesce(metadata->>'plan_locked','false')='true'
    ) then raise exception 'Products above the Free quota were not locked after expiry.'; end if;

    insert into public.store_subscriptions(user_id,plan_code,status,billing_provider)
    values(v_owner,'growth','pending','ikhokha')
    returning id into v_new_subscription;

    insert into public.platform_subscription_payments(
      subscription_id,user_id,provider,amount,currency,status,provider_transaction_id,provider_payload
    ) values(
      v_new_subscription,v_owner,'ikhokha',89,'ZAR','pending','ci-paylink-growth-1',
      jsonb_build_object('paylinkID','ci-paylink-growth-1')
    ) returning id into v_payment_id;

    if not public.confirm_platform_subscription_ikhokha(
      v_payment_id,'ci-paylink-growth-1',89,jsonb_build_object('status','SUCCESS')
    ) then raise exception 'Second iKhokha payment did not reactivate the paid plan.'; end if;
    if public.get_storefront_plan('free-plan-test-store') <> 'growth' then
      raise exception 'Paid plan was not restored after a new successful payment.';
    end if;
    if not exists(
      select 1 from public.products
      where store_id=v_store.id and slug='paid-only-sixth-product'
        and status='published' and not (metadata ? 'plan_locked')
    ) then raise exception 'Previously plan-locked products were not restored after upgrade.'; end if;

    insert into public.store_subscriptions(user_id,plan_code,status,billing_provider)
    values(v_owner,'scale','pending','ikhokha')
    returning id into v_new_subscription;
    insert into public.platform_subscription_payments(
      subscription_id,user_id,provider,amount,currency,status,provider_transaction_id,provider_payload
    ) values(
      v_new_subscription,v_owner,'ikhokha',199,'ZAR','pending','ci-paylink-scale-1',
      jsonb_build_object('paylinkID','ci-paylink-scale-1')
    ) returning id into v_payment_id;
    if not public.confirm_platform_subscription_ikhokha(
      v_payment_id,'ci-paylink-scale-1',199,jsonb_build_object('status','SUCCESS')
    ) then raise exception 'Scale plan payment did not activate.'; end if;
    if public.get_storefront_plan('free-plan-test-store') <> 'scale' then
      raise exception 'Scale plan was not activated after payment.';
    end if;
    if not exists(
      select 1 from public.stores
      where id=v_second_store.id and status='draft'
        and not (settings ? 'plan_locked')
    ) then raise exception 'Previously suspended store was not restored after Scale upgrade.'; end if;

    insert into public.store_subscriptions(user_id,plan_code,status,billing_provider)
    values(v_owner,'business','pending','ikhokha')
    returning id into v_new_subscription;
    insert into public.platform_subscription_payments(subscription_id,user_id,provider,amount,currency,status)
    values(v_new_subscription,v_owner,'ikhokha',149,'ZAR','pending')
    returning id into v_payment_id;
    if public.confirm_platform_subscription_ikhokha(
      v_payment_id,'ci-paylink-wrong-amount',100,jsonb_build_object('status','SUCCESS')
    ) then raise exception 'iKhokha confirmation accepted an amount that did not match the plan.'; end if;
    if (select status from public.store_subscriptions where id=v_new_subscription) <> 'pending' then
      raise exception 'Rejected iKhokha amount changed subscription state.';
    end if;
  end;

  update public.store_subscriptions set plan_code='free'
  where user_id=v_owner and status='active';

  raise notice 'Free-plan onboarding and subscription lifecycle regression tests passed.';
end;
$$;

rollback;
