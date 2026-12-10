-- Platform subscription checkout uniqueness and retry-safety regression tests.
-- Run only against the disposable local Supabase CI database.
begin;

do $$
declare
  v_user uuid := 'd1000000-0000-4000-8000-000000000001';
  v_subscription uuid := 'd1000000-0000-4000-8000-000000000002';
  v_payment uuid := 'd1000000-0000-4000-8000-000000000003';
  v_new_payment uuid;
  v_new_subscription uuid;
begin
  insert into auth.users
    (id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
  values
    (v_user,'authenticated','authenticated','platform-billing-ci@example.invalid','',now(),'{}'::jsonb,'{}'::jsonb,now(),now());

  insert into public.store_subscriptions (id,user_id,plan_code,status,billing_provider)
  values (v_subscription,v_user,'growth','pending','payfast');

  -- A second active or pending subscription for the same user must be rejected.
  begin
    insert into public.store_subscriptions (user_id,plan_code,status,billing_provider)
    values (v_user,'business','active','payfast');
    raise exception 'A user was allowed to create a second open subscription.';
  exception when unique_violation then
    null;
  end;

  insert into public.platform_subscription_payments
    (id,subscription_id,user_id,provider,amount,currency,status)
  values
    (v_payment,v_subscription,v_user,'payfast',89,'ZAR','pending');

  -- Repeated initiation must reuse the same pending payment, not create another.
  begin
    insert into public.platform_subscription_payments
      (subscription_id,user_id,provider,amount,currency,status)
    values
      (v_subscription,v_user,'payfast',89,'ZAR','pending');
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
    (v_subscription,v_user,'payfast',89,'ZAR','pending')
  returning id into v_new_payment;
  if v_new_payment is null then
    raise exception 'A retry after a failed payment could not be created.';
  end if;

  -- Once the subscription itself is past_due, a new subscription request is permitted.
  update public.platform_subscription_payments
  set status='failed'
  where id=v_new_payment;
  update public.store_subscriptions
  set status='past_due'
  where id=v_subscription;

  insert into public.store_subscriptions (user_id,plan_code,status,billing_provider)
  values (v_user,'growth','pending','payfast')
  returning id into v_new_subscription;
  if v_new_subscription is null then
    raise exception 'A new subscription could not be started after the prior attempt became past_due.';
  end if;

  raise notice 'Platform subscription uniqueness and retry-safety regression tests passed.';
end;
$$;

rollback;
