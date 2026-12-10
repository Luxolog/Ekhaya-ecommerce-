-- Approved Ekhaya Hub plan catalogue and entitlements.
-- Preserve existing subscription history while mapping the previous tier names:
-- legacy Growth (largest tier) becomes Scale; legacy Starter becomes Growth.
-- Existing Business subscriptions remain Business.

-- Preserve the previous highest-tier entitlements as the new Scale plan.
insert into public.plans
  (code,name,monthly_price_zar,max_stores,max_products,max_product_images,
   max_digital_products,max_bookings,max_team_members,custom_domain,
   professional_email,customer_accounts,advanced_analytics,advanced_marketing,
   notifications,is_active,paystack_test_plan_code,paystack_live_plan_code)
select
  'scale','Scale',199,max_stores,500,10,
  max_digital_products,max_bookings,max_team_members,custom_domain,
  professional_email,customer_accounts,advanced_analytics,advanced_marketing,
  notifications,is_active,paystack_test_plan_code,paystack_live_plan_code
from public.plans
where code = 'growth'
on conflict (code) do nothing;

-- Move existing legacy Growth subscribers to Scale before replacing that row.
update public.store_subscriptions
set plan_code = 'scale', updated_at = now()
where plan_code = 'growth'
  and exists (select 1 from public.plans where code = 'scale');

delete from public.plans
where code = 'growth';

-- Rebuild Growth from the former Starter tier, with the approved quota and price.
insert into public.plans
  (code,name,monthly_price_zar,max_stores,max_products,max_product_images,
   max_digital_products,max_bookings,max_team_members,custom_domain,
   professional_email,customer_accounts,advanced_analytics,advanced_marketing,
   notifications,is_active)
select
  'growth','Growth',89,1,30,8,
  max_digital_products,max_bookings,max_team_members,custom_domain,
  professional_email,customer_accounts,advanced_analytics,advanced_marketing,
  notifications,is_active
from public.plans
where code = 'starter'
on conflict (code) do update
set name = excluded.name,
    monthly_price_zar = excluded.monthly_price_zar,
    max_stores = excluded.max_stores,
    max_products = excluded.max_products,
    max_product_images = excluded.max_product_images,
    updated_at = now();

-- Move existing legacy Starter subscribers to the new Growth row.
update public.store_subscriptions
set plan_code = 'growth', updated_at = now()
where plan_code = 'starter'
  and exists (select 1 from public.plans where code = 'growth');

delete from public.plans
where code = 'starter';

-- Apply the approved Business commercial values and quotas.
update public.plans
set name = 'Business',
    monthly_price_zar = 149,
    max_stores = 1,
    max_products = 100,
    max_product_images = 10,
    paystack_test_plan_code = null,
    paystack_live_plan_code = null,
    updated_at = now()
where code = 'business';

-- Keep Scale at the previously highest-tier entitlements.
update public.plans
set name = 'Scale',
    monthly_price_zar = 199,
    max_stores = 3,
    max_products = 500,
    max_product_images = 10,
    updated_at = now()
where code = 'scale';

-- Free is one store, five products and two images per product.
update public.plans
set name = 'Free',
    monthly_price_zar = 0,
    max_stores = 1,
    max_products = 5,
    max_product_images = 2,
    max_digital_products = 0,
    max_bookings = 0,
    max_team_members = 1,
    custom_domain = false,
    professional_email = false,
    customer_accounts = false,
    advanced_analytics = false,
    advanced_marketing = false,
    notifications = '{"email":"basic"}'::jsonb,
    updated_at = now()
where code = 'free';
