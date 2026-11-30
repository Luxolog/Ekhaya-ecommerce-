-- Ensure every new merchant can create a first store on the free Starter plan.
insert into public.plans
(code,name,monthly_price_zar,max_stores,max_products,max_product_images,max_digital_products,max_bookings,max_team_members,custom_domain,professional_email,customer_accounts,advanced_analytics,advanced_marketing,notifications,is_active)
values
('free','Free',0,1,10,3,2,10,1,false,false,false,false,false,'{"email":"basic"}'::jsonb,true)
on conflict (code) do update set
 name=excluded.name,
 monthly_price_zar=0,
 max_stores=1,
 max_products=10,
 max_product_images=3,
 max_digital_products=2,
 max_bookings=10,
 max_team_members=1,
 custom_domain=false,
 professional_email=false,
 is_active=true,
 updated_at=now();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles(id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;

  insert into public.store_subscriptions(user_id, plan_code, status, current_period_start)
  values (new.id, 'free', 'active', now())
  on conflict do nothing;

  return new;
end;
$$;

-- Give existing accounts without an active plan the same no-cost onboarding entitlement.
insert into public.store_subscriptions(user_id, plan_code, status, current_period_start)
select u.id, 'free', 'active', now()
from auth.users u
where not exists (
  select 1 from public.store_subscriptions ss
  where ss.user_id = u.id and ss.status in ('active','trialing')
);
