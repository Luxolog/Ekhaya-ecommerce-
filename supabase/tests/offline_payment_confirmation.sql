-- Secure offline order-payment confirmation regression tests.
-- Run only against the disposable local CI database.
begin;

do $$
declare
  v_owner uuid := 'd3000000-0000-4000-8000-000000000001';
  v_stranger uuid := 'd3000000-0000-4000-8000-000000000002';
  v_store uuid := 'd3000000-0000-4000-8000-000000000003';
  v_offline_order uuid;
  v_online_order uuid;
  v_result record;
begin
  insert into auth.users
    (id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
  values
    (v_owner,'authenticated','authenticated','offline-owner-ci@example.invalid','',now(),'{}'::jsonb,'{}'::jsonb,now(),now()),
    (v_stranger,'authenticated','authenticated','offline-stranger-ci@example.invalid','',now(),'{}'::jsonb,'{}'::jsonb,now(),now());

  insert into public.stores(id,owner_user_id,name,slug)
  values(v_store,v_owner,'Offline payment CI store','offline-payment-ci-store');

  insert into public.orders
    (store_id,status,payment_status,currency,subtotal,discount_total,shipping_total,tax_total,grand_total,customer_email)
  values
    (v_store,'pending','unpaid','ZAR',100,0,0,0,100,'offline-customer@example.invalid')
  returning id into v_offline_order;

  insert into public.orders
    (store_id,status,payment_status,currency,subtotal,discount_total,shipping_total,tax_total,grand_total,customer_email)
  values
    (v_store,'pending','unpaid','ZAR',200,0,0,0,200,'online-customer@example.invalid')
  returning id into v_online_order;

  insert into public.payment_transactions(store_id,order_id,provider,amount,currency,status)
  values(v_store,v_online_order,'payfast',200,'ZAR','pending');

  if has_function_privilege('anon','public.confirm_store_offline_order_payment(uuid)','EXECUTE') then
    raise exception 'Anonymous users can execute offline payment confirmation.';
  end if;

  perform set_config('request.jwt.claim.sub',v_stranger::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',v_stranger,'role','authenticated')::text,true);
  begin
    perform * from public.confirm_store_offline_order_payment(v_offline_order);
    raise exception 'An unrelated user confirmed a merchant offline payment.';
  exception when others then
    if sqlerrm = 'An unrelated user confirmed a merchant offline payment.' then raise; end if;
    if sqlerrm not like '%Only the store owner or an administrator%' then raise; end if;
  end;

  perform set_config('request.jwt.claim.sub',v_owner::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',v_owner,'role','authenticated')::text,true);

  begin
    perform * from public.confirm_store_offline_order_payment(v_online_order);
    raise exception 'A merchant manually confirmed an order with an online payment attempt.';
  exception when others then
    if sqlerrm = 'A merchant manually confirmed an order with an online payment attempt.' then raise; end if;
    if sqlerrm not like '%provider must confirm the payment%' then raise; end if;
  end;

  select * into v_result from public.confirm_store_offline_order_payment(v_offline_order);
  if v_result.payment_status <> 'paid' or v_result.status <> 'paid' then
    raise exception 'Owner confirmation did not mark the offline order paid.';
  end if;

  -- Repeated confirmation is idempotent and does not create another transition.
  select * into v_result from public.confirm_store_offline_order_payment(v_offline_order);
  if v_result.payment_status <> 'paid' or v_result.status <> 'paid' then
    raise exception 'Repeated owner confirmation was not idempotent.';
  end if;

  raise notice 'Offline payment confirmation authorization and idempotency tests passed.';
end;
$$;

rollback;
