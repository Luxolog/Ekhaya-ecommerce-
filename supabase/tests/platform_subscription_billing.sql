-- Platform subscription checkout uniqueness and retry-safety regression tests.
-- Run only against the disposable local Supabase CI database.
begin;

do $$
declare
  v_user uuid := 'd1000000-0000-4000-8000-000000000001';
  v_free_subscription uuid := 'd1000000-0000-4000-8000-000000000004';
  v_active_subscription uuid := 'd1000000-0000-4000-8000-000000000014';
  v_subscription uuid := 'd1000000-0000-4000-8000-000000000002';
  v_payment uuid := 'd1000000-0000-4000-8000-000000000003';
  v_new_payment uuid;
  v_new_subscription uuid;
  v_amount numeric(10,2);
  v_ikhokha_user uuid := 'd1000000-0000-4000-8000-000000000005';
  v_ikhokha_subscription uuid := 'd1000000-0000-4000-8000-000000000006';
  v_ikhokha_payment uuid := 'd1000000-0000-4000-8000-000000000007';
  v_paystack_user uuid := 'd1000000-0000-4000-8000-000000000008';
  v_paystack_subscription uuid := 'd1000000-0000-4000-8000-000000000009';
  v_paystack_payment uuid := 'd1000000-0000-4000-8000-000000000010';
  v_growth_user uuid := 'd1000000-0000-4000-8000-000000000011';
  v_free_store uuid := 'd1000000-0000-4000-8000-000000000012';
  v_growth_store uuid := 'd1000000-0000-4000-8000-000000000013';
begin
  -- Approved catalogue and entitlement values must remain database-enforced.
  if not exists (
    select 1 from public.plans
    where code='free' and monthly_price_zar=0
      and max_stores=1 and max_products=5 and max_product_images=2
  ) then
    raise exception 'Free plan must include one store, five products and two images per product.';
  end if;

  if exists (select 1 from public.plans where code in ('free','growth') and custom_domain) then
    raise exception 'Free and Growth must not include custom domains.';
  end if;
  if exists (select 1 from public.plans where code in ('business','scale') and not custom_domain) then
    raise exception 'Business and Scale must include custom domains.';
  end if;

  if not exists (
    select 1 from public.plans
    where code='growth' and name='Growth' and monthly_price_zar=89
      and max_stores=1 and max_products=30 and max_product_images=8
  ) then
    raise exception 'Growth plan pricing or entitlements do not match the approved catalogue.';
  end if;

  if not exists (
    select 1 from public.plans
    where code='business' and name='Business' and monthly_price_zar=149
      and max_stores=1 and max_products=100 and max_product_images=10
  ) then
    raise exception 'Business plan pricing or entitlements do not match the approved catalogue.';
  end if;

  if not exists (
    select 1 from public.plans
    where code='scale' and name='Scale' and monthly_price_zar=199
      and max_stores=3 and max_products=500 and max_product_images=10
  ) then
    raise exception 'Scale plan pricing or entitlements do not match the approved catalogue.';
  end if;

  insert into auth.users
    (id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
  values
    (v_user,'authenticated','authenticated','platform-billing-ci@example.invalid','',now(),'{}'::jsonb,'{}'::jsonb,now(),now());

  select monthly_price_zar into v_amount from public.plans where code='growth' and is_active;
  if v_amount is null then raise exception 'The Growth plan fixture is missing.'; end if;

  -- Every merchant may already have an active Free entitlement. It must not
  -- block a paid checkout or count as an existing paid subscription.
  insert into public.store_subscriptions (id,user_id,plan_code,status,billing_provider)
  values (v_free_subscription,v_user,'free','active','manual');

  insert into public.stores (id,owner_user_id,name,slug)
  values (v_free_store,v_user,'Free plan test store','free-plan-entitlement-ci');
  -- Free permits manual/offline payment connections only and blocks custom domains.
  insert into public.payment_provider_connections (store_id,provider)
  values (v_free_store,'manual');
  begin
    insert into public.payment_provider_connections (store_id,provider)
    values (v_free_store,'payfast');
    raise exception 'Free plan unexpectedly allowed an online gateway connection.';
  exception when insufficient_privilege then
    null;
  end;
  begin
    insert into public.store_domains (store_id,domain)
    values (v_free_store,'free-plan-entitlement-ci.example.invalid');
    raise exception 'Free plan unexpectedly allowed a custom domain.';
  exception when insufficient_privilege then
    null;
  end;

  -- Growth can connect a merchant gateway but still cannot connect a custom domain.
  insert into auth.users
    (id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
  values
    (v_growth_user,'authenticated','authenticated','growth-entitlement-ci@example.invalid','',now(),'{}'::jsonb,'{}'::jsonb,now(),now());
  insert into public.store_subscriptions (user_id,plan_code,status,billing_provider)
  values (v_growth_user,'growth','active','manual');
  insert into public.stores (id,owner_user_id,name,slug)
  values (v_growth_store,v_growth_user,'Growth plan test store','growth-plan-entitlement-ci');
  insert into public.payment_provider_connections (store_id,provider)
  values (v_growth_store,'payfast');
  begin
    insert into public.store_domains (store_id,domain)
    values (v_growth_store,'growth-plan-entitlement-ci.example.invalid');
    raise exception 'Growth plan unexpectedly allowed a custom domain.';
  exception when insufficient_privilege then
    null;
  end;

  insert into public.store_subscriptions (id,user_id,plan_code,status,billing_provider)
  values (v_subscription,v_user,'growth','pending','payfast');

  -- One active paid entitlement may coexist with one pending paid upgrade.
  insert into public.store_subscriptions (id,user_id,plan_code,status,billing_provider)
  values (v_active_subscription,v_user,'business','active','manual');

  -- A second active paid entitlement must be rejected.
  begin
    insert into public.store_subscriptions (user_id,plan_code,status,billing_provider)
    values (v_user,'scale','active','manual');
    raise exception 'A user was allowed to create a second active paid entitlement.';
  exception when unique_violation then
    null;
  end;

  -- A second pending checkout must also be rejected.
  begin
    insert into public.store_subscriptions (user_id,plan_code,status,billing_provider)
    values (v_user,'business','pending','payfast');
    raise exception 'A user was allowed to create a second pending paid checkout.';
  exception when unique_violation then
    null;
  end;

  insert into public.platform_subscription_payments
    (id,subscription_id,user_id,provider,amount,currency,status)
  values
    (v_payment,v_subscription,v_user,'payfast',v_amount,'ZAR','pending');

  -- Repeated initiation must reuse the same pending payment, not create another.
  begin
    insert into public.platform_subscription_payments
      (subscription_id,user_id,provider,amount,currency,status)
    values
      (v_subscription,v_user,'payfast',v_amount,'ZAR','pending');
    raise exception 'A subscription was allowed to have two pending payment attempts.';
  exception when unique_violation then
    null;
  end;

  -- Once the previous attempt is failed, a new payment attempt is permitted.
  update public.platform_subscription_payments
  set status='failed'
  where id=v_payment;
  insert into public.platform_subscription_payments
    (subscription_id,user_id,provider,amount,currency,status)
  values
    (v_subscription,v_user,'payfast',v_amount,'ZAR','pending')
  returning id into v_new_payment;
  if v_new_payment is null then
    raise exception 'A retry after a failed payment could not be created.';
  end if;

  -- A past_due paid subscription remains open and must block a second paid
  -- subscription. Once it is explicitly expired, a fresh checkout is permitted.
  update public.platform_subscription_payments
  set status='failed'
  where id=v_new_payment;
  update public.store_subscriptions
  set status='past_due'
  where id=v_subscription;

  begin
    insert into public.store_subscriptions (user_id,plan_code,status,billing_provider)
    values (v_user,'growth','pending','payfast');
    raise exception 'A second paid subscription was allowed while the previous one was past_due.';
  exception when unique_violation then
    null;
  end;

  update public.store_subscriptions
  set status='expired'
  where id=v_subscription;

  insert into public.store_subscriptions (user_id,plan_code,status,billing_provider)
  values (v_user,'growth','pending','payfast')
  returning id into v_new_subscription;
  if v_new_subscription is null then
    raise exception 'A new subscription could not be started after the prior subscription was expired.';
  end if;

  -- The PayFast confirmation RPC must reject amount tampering, then activate
  -- the matching pending plan exactly once after a verified provider notification.
  insert into public.platform_subscription_payments
    (subscription_id,user_id,provider,amount,currency,status)
  values
    (v_new_subscription,v_user,'payfast',v_amount,'ZAR','pending')
  returning id into v_payment;

  if public.confirm_platform_subscription_payfast(v_payment,'PF-CI-TRANSACTION',v_amount + 10,'{}'::jsonb) then
    raise exception 'PayFast confirmation accepted an incorrect amount.';
  end if;

  if not public.confirm_platform_subscription_payfast(v_payment,'PF-CI-TRANSACTION',v_amount,'{}'::jsonb) then
    raise exception 'PayFast confirmation rejected a valid pending subscription payment.';
  end if;

  if not public.confirm_platform_subscription_payfast(v_payment,'PF-CI-TRANSACTION',v_amount,'{}'::jsonb) then
    raise exception 'Repeated PayFast confirmation was not idempotent.';
  end if;

  if public.fail_platform_subscription_payfast(v_payment,'{}'::jsonb) then
    raise exception 'A failed notification overwrote an already successful payment.';
  end if;

  if (select status from public.store_subscriptions where id=v_new_subscription) <> 'active' then
    raise exception 'Successful PayFast confirmation did not activate the subscription.';
  end if;

  if (select status from public.store_subscriptions where id=v_free_subscription) <> 'expired' then
    raise exception 'Successful paid activation did not retire the previous Free entitlement.';
  end if;
  if (select status from public.store_subscriptions where id=v_active_subscription) <> 'expired' then
    raise exception 'Successful paid upgrade did not retire the previous active paid entitlement.';
  end if;

  if (select status from public.platform_subscription_payments where id=v_payment) <> 'succeeded' then
    raise exception 'Successful PayFast confirmation did not mark the payment succeeded.';
  end if;

  if has_function_privilege('anon','public.confirm_platform_subscription_payfast(uuid,text,numeric,jsonb)','EXECUTE')
     or has_function_privilege('authenticated','public.confirm_platform_subscription_payfast(uuid,text,numeric,jsonb)','EXECUTE') then
    raise exception 'Untrusted roles can execute the PayFast subscription confirmation RPC.';
  end if;

  -- iKhokha must be accepted by the subscription provider constraint and
  -- its verified payment confirmation must activate the subscription.
  insert into auth.users
    (id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
  values
    (v_ikhokha_user,'authenticated','authenticated','ikhokha-billing-ci@example.invalid','',now(),'{}'::jsonb,'{}'::jsonb,now(),now());

  insert into public.store_subscriptions (id,user_id,plan_code,status,billing_provider)
  values (v_ikhokha_subscription,v_ikhokha_user,'growth','pending','ikhokha');

  insert into public.platform_subscription_payments
    (id,subscription_id,user_id,provider,amount,currency,status)
  values
    (v_ikhokha_payment,v_ikhokha_subscription,v_ikhokha_user,'ikhokha',v_amount,'ZAR','pending');

  if not public.confirm_platform_subscription_ikhokha(
    v_ikhokha_payment,'IK-CI-TRANSACTION',v_amount,'{}'::jsonb
  ) then
    raise exception 'iKhokha confirmation rejected a valid pending subscription payment.';
  end if;

  if (select status from public.store_subscriptions where id=v_ikhokha_subscription) <> 'active' then
    raise exception 'Successful iKhokha confirmation did not activate the subscription.';
  end if;

  if (select status from public.platform_subscription_payments where id=v_ikhokha_payment) <> 'succeeded' then
    raise exception 'Successful iKhokha confirmation did not mark the payment succeeded.';
  end if;

  -- Paystack recurring confirmation must accept the provider, persist mandate
  -- references, and remain idempotent when callback and webhook both arrive.
  insert into auth.users
    (id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
  values
    (v_paystack_user,'authenticated','authenticated','paystack-billing-ci@example.invalid','',now(),'{}'::jsonb,'{}'::jsonb,now(),now());

  insert into public.store_subscriptions (id,user_id,plan_code,status,billing_provider)
  values (v_paystack_subscription,v_paystack_user,'growth','pending','paystack');

  insert into public.platform_subscription_payments
    (id,subscription_id,user_id,provider,amount,currency,status)
  values
    (v_paystack_payment,v_paystack_subscription,v_paystack_user,'paystack',v_amount,'ZAR','pending');

  if not public.confirm_platform_subscription_paystack(
    v_paystack_payment,'PS-CI-TRANSACTION',v_amount,'{}'::jsonb,
    'SUB-CI-RECURRING','CUS-CI-CUSTOMER',now() + interval '1 month'
  ) then
    raise exception 'Paystack confirmation rejected a valid pending subscription payment.';
  end if;

  if not public.confirm_platform_subscription_paystack(
    v_paystack_payment,'PS-CI-TRANSACTION',v_amount,'{}'::jsonb,
    'SUB-CI-RECURRING','CUS-CI-CUSTOMER',now() + interval '1 month'
  ) then
    raise exception 'Repeated Paystack confirmation was not idempotent.';
  end if;

  if (select status from public.store_subscriptions where id=v_paystack_subscription) <> 'active' then
    raise exception 'Successful Paystack confirmation did not activate the subscription.';
  end if;

  if (select provider_subscription_reference from public.store_subscriptions where id=v_paystack_subscription) <> 'SUB-CI-RECURRING' then
    raise exception 'Paystack subscription reference was not persisted.';
  end if;

  if (select provider_customer_reference from public.store_subscriptions where id=v_paystack_subscription) <> 'CUS-CI-CUSTOMER' then
    raise exception 'Paystack customer reference was not persisted.';
  end if;

  raise notice 'Platform subscription uniqueness, retry-safety and confirmation regression tests passed.';
end;
$$;

rollback;
