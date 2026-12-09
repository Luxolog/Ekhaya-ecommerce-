begin;

-- Preserve active Business subscriptions while moving only unused legacy plan codes.
update public.plans set code = 'free', name = 'Free' where code = 'starter';
update public.plans set code = 'scale', name = 'Scale' where code = 'growth';

update public.plans
set monthly_price_zar = 0,
    max_stores = 1,
    max_products = 5,
    max_product_images = 3,
    max_digital_products = 0,
    max_bookings = 0,
    max_team_members = 1,
    custom_domain = false,
    professional_email = false,
    customer_accounts = false,
    advanced_analytics = false,
    advanced_marketing = false,
    notifications = '{"email":"basic","checkout":"disabled","order_enquiries":"enabled"}'::jsonb,
    theme_access = array['minimal','retail'],
    advanced_theme_customization = false,
    is_active = true,
    updated_at = now()
where code = 'free';

update public.plans
set monthly_price_zar = 149,
    max_stores = 1,
    max_products = 100,
    max_product_images = 10,
    max_digital_products = 20,
    max_bookings = 100,
    max_team_members = 2,
    custom_domain = true,
    professional_email = false,
    customer_accounts = true,
    advanced_analytics = true,
    advanced_marketing = false,
    notifications = '{"email":"email_and_order_status","checkout":"pending_provider_approval"}'::jsonb,
    theme_access = array['minimal','luxury','boutique','retail','beauty','driving','insurance','household'],
    advanced_theme_customization = true,
    is_active = true,
    updated_at = now()
where code = 'business';

update public.plans
set monthly_price_zar = 199,
    max_stores = 3,
    max_products = 500,
    max_product_images = 10,
    max_digital_products = 100,
    max_bookings = 500,
    max_team_members = 5,
    custom_domain = true,
    professional_email = false,
    customer_accounts = true,
    advanced_analytics = true,
    advanced_marketing = true,
    notifications = '{"email":"email_order_status_and_marketing","checkout":"pending_provider_approval"}'::jsonb,
    theme_access = array['minimal','luxury','boutique','retail','beauty','driving','insurance','household'],
    advanced_theme_customization = true,
    is_active = true,
    updated_at = now()
where code = 'scale';

insert into public.plans (
  code,name,monthly_price_zar,max_stores,max_products,max_product_images,
  max_digital_products,max_bookings,max_team_members,custom_domain,
  professional_email,customer_accounts,advanced_analytics,advanced_marketing,
  notifications,is_active,theme_access,advanced_theme_customization
) values (
  'growth','Growth',89,1,30,8,10,50,1,true,false,false,false,false,
  '{"email":"basic","checkout":"pending_provider_approval"}'::jsonb,true,
  array['minimal','luxury','boutique','retail','beauty','driving','insurance','household'],false
);

create or replace function public.create_store_for_current_user(
  store_name text,
  store_slug text,
  store_description text default null
)
returns public.stores
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  uid uuid := auth.uid();
  selected_plan public.plans%rowtype;
  created_store public.stores%rowtype;
  store_count integer;
  has_subscription boolean := false;
begin
  if uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select p.* into selected_plan
  from public.store_subscriptions ss
  join public.plans p on p.code = ss.plan_code
  where ss.user_id = uid and ss.status in ('active','trialing')
  order by ss.created_at desc
  limit 1;

  has_subscription := found;

  if not has_subscription then
    select p.* into selected_plan from public.plans p where p.code = 'free' and p.is_active = true;
    if not found then
      raise exception 'Free plan is not configured' using errcode = 'P0001';
    end if;
  end if;

  select count(*) into store_count
  from public.stores s
  where s.owner_user_id = uid and s.status <> 'archived';

  if store_count >= selected_plan.max_stores then
    raise exception 'Your current plan store limit has been reached' using errcode = 'P0001';
  end if;

  insert into public.stores(owner_user_id,name,slug,description)
  values (uid, trim(store_name), lower(trim(store_slug)), store_description)
  returning * into created_store;

  if not has_subscription then
    insert into public.store_subscriptions(user_id,plan_code,status,billing_provider,current_period_start)
    values (uid,'free','active','manual',now());
  end if;

  return created_store;
end;
$function$;

commit;

