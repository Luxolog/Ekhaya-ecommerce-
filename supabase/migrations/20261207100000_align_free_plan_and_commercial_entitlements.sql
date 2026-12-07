-- Align the database entitlement matrix with the approved Ekhaya Hub commercial model.
-- Existing subscription rows are retained; the legacy Starter plan is retired from new selection.

insert into public.plans
(code,name,monthly_price_zar,max_stores,max_products,max_product_images,max_digital_products,max_bookings,max_team_members,custom_domain,professional_email,customer_accounts,advanced_analytics,advanced_marketing,notifications,is_active)
values
('free','Free',0,1,5,3,0,0,1,false,false,false,false,false,'{"email":"basic"}'::jsonb,true),
('growth','Growth',89,1,30,8,10,100,1,true,true,false,false,false,'{"email":"email_and_order_status"}'::jsonb,true),
('business','Business',149,1,100,10,30,250,1,true,true,true,true,false,'{"email":"email_order_status_and_marketing"}'::jsonb,true),
('scale','Scale',199,3,500,10,100,500,5,true,true,true,true,true,'{"email":"email_order_status_and_marketing"}'::jsonb,true)
on conflict (code) do update set
  name = excluded.name,
  monthly_price_zar = excluded.monthly_price_zar,
  max_stores = excluded.max_stores,
  max_products = excluded.max_products,
  max_product_images = excluded.max_product_images,
  max_digital_products = excluded.max_digital_products,
  max_bookings = excluded.max_bookings,
  max_team_members = excluded.max_team_members,
  custom_domain = excluded.custom_domain,
  professional_email = excluded.professional_email,
  customer_accounts = excluded.customer_accounts,
  advanced_analytics = excluded.advanced_analytics,
  advanced_marketing = excluded.advanced_marketing,
  notifications = excluded.notifications,
  is_active = excluded.is_active,
  updated_at = now();

update public.plans
set is_active = false, updated_at = now()
where code = 'starter';

-- Existing accounts without a current paid/trial plan receive the Free entitlement.
insert into public.store_subscriptions (user_id, plan_code, status)
select u.id, 'free', 'active'
from auth.users u
where not exists (
  select 1 from public.store_subscriptions ss
  where ss.user_id = u.id and ss.status in ('active','trialing')
);

-- Store creation is an authenticated, verified-email action. A merchant without
-- an active paid/trial plan is assigned Free automatically, with one-store quota.
create or replace function public.create_store_for_current_user(
  store_name text,
  store_slug text,
  store_description text default null
)
returns public.stores
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  selected_plan public.plans%rowtype;
  created_store public.stores%rowtype;
  store_count integer;
  confirmed_at timestamptz;
begin
  if uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select u.email_confirmed_at into confirmed_at
  from auth.users u
  where u.id = uid
  for update;

  if confirmed_at is null then
    raise exception 'Verify your email address before creating a store' using errcode = '42501';
  end if;

  select p.* into selected_plan
  from public.store_subscriptions ss
  join public.plans p on p.code = ss.plan_code
  where ss.user_id = uid
    and ss.status in ('active','trialing')
    and p.is_active
  order by ss.created_at desc
  limit 1;

  if not found then
    select p.* into selected_plan
    from public.plans p
    where p.code = 'free' and p.is_active;

    if not found then
      raise exception 'Free plan is not configured' using errcode = 'P0001';
    end if;

    insert into public.store_subscriptions (user_id, plan_code, status)
    values (uid, 'free', 'active');
  end if;

  select count(*) into store_count
  from public.stores s
  where s.owner_user_id = uid and s.status <> 'archived';

  if store_count >= selected_plan.max_stores then
    raise exception 'Your current plan store limit has been reached' using errcode = 'P0001';
  end if;

  insert into public.stores(owner_user_id,name,slug,description)
  values (uid, trim(store_name), lower(trim(store_slug)), nullif(trim(store_description), ''))
  returning * into created_store;

  return created_store;
end;
$$;

revoke all on function public.create_store_for_current_user(text,text,text) from public, anon;
grant execute on function public.create_store_for_current_user(text,text,text) to authenticated;
