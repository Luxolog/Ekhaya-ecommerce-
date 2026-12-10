-- Approved Ekhaya Hub plan catalogue and entitlements.
-- Support both the legacy Starter/Growth catalogue and the production branch
-- where Growth, Business and Scale already exist at their approved price points.
-- Never delete the existing Growth plan unless it is demonstrably the old
-- highest tier; preserve all subscriber references during any legacy mapping.

do $$
declare
  v_growth_is_legacy boolean := false;
  v_starter_exists boolean := false;
begin
  select exists(
    select 1 from public.plans
    where code='growth'
      and (monthly_price_zar > 89 or max_products > 30 or max_stores > 1)
  ) into v_growth_is_legacy;

  select exists(select 1 from public.plans where code='starter')
  into v_starter_exists;

  if v_growth_is_legacy then
    if not exists(select 1 from public.plans where code='scale') then
      insert into public.plans
        (code,name,monthly_price_zar,max_stores,max_products,max_product_images,
         max_digital_products,max_bookings,max_team_members,custom_domain,
         professional_email,customer_accounts,advanced_analytics,advanced_marketing,
         notifications,is_active)
      select
        'scale','Scale',199,max_stores,500,10,
        max_digital_products,max_bookings,max_team_members,custom_domain,
        professional_email,customer_accounts,advanced_analytics,advanced_marketing,
        notifications,is_active
      from public.plans where code='growth';
    end if;

    update public.store_subscriptions
    set plan_code='scale',updated_at=now()
    where plan_code='growth';

    delete from public.plans where code='growth';
  end if;

  if v_starter_exists then
    if not exists(select 1 from public.plans where code='growth') then
      insert into public.plans
        (code,name,monthly_price_zar,max_stores,max_products,max_product_images,
         max_digital_products,max_bookings,max_team_members,custom_domain,
         professional_email,customer_accounts,advanced_analytics,advanced_marketing,
         notifications,is_active)
      select
        'growth','Growth',89,1,30,8,
        max_digital_products,max_bookings,max_team_members,false,
        professional_email,customer_accounts,advanced_analytics,advanced_marketing,
        notifications,is_active
      from public.plans where code='starter';
    end if;

    update public.store_subscriptions
    set plan_code='growth',updated_at=now()
    where plan_code='starter';

    delete from public.plans where code='starter';
  end if;

  if not exists(select 1 from public.plans where code='growth') then
    insert into public.plans
      (code,name,monthly_price_zar,max_stores,max_products,max_product_images,
       max_digital_products,max_bookings,max_team_members,custom_domain,
       professional_email,customer_accounts,advanced_analytics,advanced_marketing,
       notifications,is_active)
    select
      'growth','Growth',89,1,30,8,
      max_digital_products,max_bookings,max_team_members,false,
      false,false,false,false,notifications,is_active
    from public.plans where code='business';
  end if;

  if not exists(select 1 from public.plans where code='scale') then
    insert into public.plans
      (code,name,monthly_price_zar,max_stores,max_products,max_product_images,
       max_digital_products,max_bookings,max_team_members,custom_domain,
       professional_email,customer_accounts,advanced_analytics,advanced_marketing,
       notifications,is_active)
    select
      'scale','Scale',199,3,500,10,
      max_digital_products,max_bookings,max_team_members,true,
      professional_email,customer_accounts,advanced_analytics,advanced_marketing,
      notifications,is_active
    from public.plans where code='business';
  end if;
end;
$$;

-- Enforce the approved commercial values without replacing an already-correct
-- plan row or discarding its additional entitlement configuration.
update public.plans
set name='Growth',monthly_price_zar=89,max_stores=1,max_products=30,
    max_product_images=8,custom_domain=false,updated_at=now()
where code='growth';

update public.plans
set name='Business',monthly_price_zar=149,max_stores=1,max_products=100,
    max_product_images=10,custom_domain=true,
    paystack_test_plan_code=null,paystack_live_plan_code=null,updated_at=now()
where code='business';

update public.plans
set name='Scale',monthly_price_zar=199,max_stores=3,max_products=500,
    max_product_images=10,custom_domain=true,updated_at=now()
where code='scale';

update public.plans
set name='Free',monthly_price_zar=0,max_stores=1,max_products=5,
    max_product_images=2,max_digital_products=0,max_bookings=0,max_team_members=1,
    custom_domain=false,professional_email=false,customer_accounts=false,
    advanced_analytics=false,advanced_marketing=false,
    notifications='{"email":"basic"}'::jsonb,updated_at=now()
where code='free';
