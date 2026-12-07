-- Free-plan onboarding regression tests. Run only against the disposable local CI database.
begin;

do $$
declare
  v_owner uuid := 'f1000000-0000-4000-8000-000000000001';
  v_store public.stores%rowtype;
  v_count integer;
  i integer;
begin
  insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values (v_owner, 'authenticated', 'authenticated', 'free-plan-ci@example.invalid', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now());

  perform set_config('request.jwt.claim.sub', v_owner::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub',v_owner,'role','authenticated','email','free-plan-ci@example.invalid','email_confirmed_at',now())::text, true);

  select count(*) into v_count from public.plans
  where (code='free' and monthly_price_zar=0 and max_stores=1 and max_products=5 and max_product_images=3)
     or (code='growth' and monthly_price_zar=89 and max_stores=1 and max_products=30 and max_product_images=8)
     or (code='business' and monthly_price_zar=149 and max_stores=1 and max_products=100 and max_product_images=10)
     or (code='scale' and monthly_price_zar=199 and max_stores=3 and max_products=500 and max_product_images=10);
  if v_count <> 4 then raise exception 'Approved four-plan pricing or quota matrix is incorrect.'; end if;

  v_store := public.create_store_for_current_user('Free Plan Test Store','free-plan-test-store','CI onboarding');
  if v_store.id is null then raise exception 'Free merchant could not create a store.'; end if;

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

  begin
    perform public.create_store_for_current_user('Second Store','free-plan-second-store',null);
    raise exception 'Free plan incorrectly allowed a second store.';
  exception when others then
    if sqlerrm = 'Free plan incorrectly allowed a second store.' then raise; end if;
    if sqlerrm not like '%store limit has been reached%' then raise; end if;
  end;

  raise notice 'Free-plan onboarding and entitlement regression tests passed.';
end;
$$;

rollback;
