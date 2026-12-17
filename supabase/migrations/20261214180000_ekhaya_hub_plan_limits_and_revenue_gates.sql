-- Ekhaya Hub approved plan limits and rolling three-month revenue upgrade policy.
-- Forward-only migration: preserves existing merchant data and subscriptions.

alter table public.plans
  add column if not exists monthly_revenue_limit_zar numeric(12,2);

insert into public.plans
  (code,name,monthly_price_zar,max_stores,max_products,max_product_images,max_digital_products,
   max_bookings,max_team_members,custom_domain,professional_email,customer_accounts,
   advanced_analytics,advanced_marketing,notifications,monthly_revenue_limit_zar,is_active)
values
  ('free','Free',0,1,5,3,0,0,1,false,false,false,false,false,'{"email":"basic"}',5000,true),
  ('growth','Growth',89,1,30,5,0,0,1,true,false,false,false,false,'{"email":"basic"}',15000,true),
  ('business','Business',149,1,70,8,0,0,2,true,false,false,true,false,'{"email":"email_and_order_status"}',30000,true),
  ('scale','Scale',199,3,150,10,0,0,5,true,true,true,true,true,'{"email":"email_order_status_and_marketing"}',null,true)
on conflict (code) do update set
  name=excluded.name,
  monthly_price_zar=excluded.monthly_price_zar,
  max_stores=excluded.max_stores,
  max_products=excluded.max_products,
  max_product_images=excluded.max_product_images,
  max_digital_products=excluded.max_digital_products,
  max_bookings=excluded.max_bookings,
  max_team_members=excluded.max_team_members,
  custom_domain=excluded.custom_domain,
  professional_email=excluded.professional_email,
  customer_accounts=excluded.customer_accounts,
  advanced_analytics=excluded.advanced_analytics,
  advanced_marketing=excluded.advanced_marketing,
  notifications=excluded.notifications,
  monthly_revenue_limit_zar=excluded.monthly_revenue_limit_zar,
  is_active=true,
  updated_at=now();

create table if not exists public.plan_revenue_gates (
  user_id uuid primary key references auth.users(id) on delete cascade,
  exceeded_at timestamptz,
  last_average_monthly_revenue_zar numeric(12,2) not null default 0,
  last_checked_at timestamptz not null default now()
);

alter table public.plan_revenue_gates enable row level security;
revoke all on public.plan_revenue_gates from anon, authenticated;

create or replace function private.account_plan_code(target_user_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select ss.plan_code
    from public.store_subscriptions ss
    join public.plans p on p.code=ss.plan_code and p.is_active
    where ss.user_id=target_user_id and ss.status in ('active','trialing')
    order by ss.created_at desc
    limit 1
  ), 'free');
$$;

create or replace function private.account_average_monthly_revenue(target_user_id uuid)
returns numeric
language sql
volatile
security definer
set search_path = ''
as $$
  -- VOLATILE is required because this function is called from an AFTER UPDATE trigger.
  -- A STABLE function would retain the statement snapshot and miss the order just marked paid.
  select coalesce(round(sum(o.grand_total) / 3.0, 2), 0)
  from public.orders o
  join public.stores s on s.id=o.store_id
  where s.owner_user_id=target_user_id
    and o.payment_status='paid'
    and o.status not in ('cancelled','refunded')
    and o.placed_at >= now() - interval '3 months'
    and o.placed_at <= now();
$$;

create or replace function private.refresh_account_revenue_gate(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  revenue_limit numeric(12,2);
  average_revenue numeric(12,2);
begin
  select p.monthly_revenue_limit_zar into revenue_limit
  from public.plans p
  where p.code=private.account_plan_code(target_user_id)
    and p.is_active;

  average_revenue := private.account_average_monthly_revenue(target_user_id);

  insert into public.plan_revenue_gates(user_id,exceeded_at,last_average_monthly_revenue_zar,last_checked_at)
  values (
    target_user_id,
    case when revenue_limit is not null and average_revenue > revenue_limit then now() else null end,
    average_revenue,
    now()
  )
  on conflict (user_id) do update set
    exceeded_at=case
      when revenue_limit is null or average_revenue <= revenue_limit then null
      else coalesce(public.plan_revenue_gates.exceeded_at, now())
    end,
    last_average_monthly_revenue_zar=excluded.last_average_monthly_revenue_zar,
    last_checked_at=now();
end;
$$;

create or replace function private.track_paid_order_revenue_gate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare owner_id uuid;
begin
  if new.payment_status is distinct from old.payment_status then
    select s.owner_user_id into owner_id from public.stores s where s.id=new.store_id;
    if owner_id is not null then
      perform private.refresh_account_revenue_gate(owner_id);
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists track_paid_order_revenue_gate on public.orders;
create trigger track_paid_order_revenue_gate
after update of payment_status on public.orders
for each row execute function private.track_paid_order_revenue_gate();

create or replace function private.enforce_revenue_upgrade_grace()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_id uuid;
  gate public.plan_revenue_gates%rowtype;
  revenue_limit numeric(12,2);
  average_revenue numeric(12,2);
begin
  select s.owner_user_id into owner_id from public.stores s where s.id=new.store_id;
  if owner_id is null then raise exception 'Store not found'; end if;

  perform private.refresh_account_revenue_gate(owner_id);

  select * into gate from public.plan_revenue_gates where user_id=owner_id;
  select p.monthly_revenue_limit_zar into revenue_limit
  from public.plans p where p.code=private.account_plan_code(owner_id) and p.is_active;
  average_revenue := private.account_average_monthly_revenue(owner_id);

  if revenue_limit is not null
     and average_revenue > revenue_limit
     and gate.exceeded_at is not null
     and gate.exceeded_at <= now() - interval '7 days' then
    raise exception 'Your store revenue is above your plan limit. Please upgrade your Ekhaya Hub plan to accept new orders.';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_revenue_upgrade_grace on public.orders;
create trigger enforce_revenue_upgrade_grace
before insert on public.orders
for each row execute function private.enforce_revenue_upgrade_grace();

create or replace function private.enforce_product_plan_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_id uuid;
  plan_row public.plans%rowtype;
  product_count integer;
  digital_count integer;
begin
  if tg_op='UPDATE' and new.store_id=old.store_id and new.product_type=old.product_type then
    return new;
  end if;

  select s.owner_user_id into owner_id from public.stores s where s.id=new.store_id;
  if owner_id is null then raise exception 'Store not found'; end if;

  select p.* into plan_row
  from public.plans p
  where p.code=private.account_plan_code(owner_id) and p.is_active;
  if not found then raise exception 'Your Ekhaya Hub plan could not be verified'; end if;

  select count(*) into product_count
  from public.products p
  join public.stores s on s.id=p.store_id
  where s.owner_user_id=owner_id
    and (tg_op='INSERT' or p.id<>new.id);

  if product_count >= plan_row.max_products then
    raise exception 'Your % plan allows up to % products across your account', plan_row.name, plan_row.max_products;
  end if;

  if new.product_type='digital' then
    select count(*) into digital_count
    from public.products p
    join public.stores s on s.id=p.store_id
    where s.owner_user_id=owner_id and p.product_type='digital'
      and (tg_op='INSERT' or p.id<>new.id);
    if digital_count >= plan_row.max_digital_products then
      raise exception 'Your % plan allows up to % digital products across your account', plan_row.name, plan_row.max_digital_products;
    end if;
  end if;
  return new;
end;
$$;

create or replace function private.enforce_product_image_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_id uuid;
  plan_row public.plans%rowtype;
  image_count integer;
begin
  if tg_op='UPDATE' and new.product_id=old.product_id and new.store_id=old.store_id then
    return new;
  end if;
  select s.owner_user_id into owner_id from public.stores s where s.id=new.store_id;
  if owner_id is null then raise exception 'Store not found'; end if;

  select p.* into plan_row from public.plans p
  where p.code=private.account_plan_code(owner_id) and p.is_active;
  if not found then raise exception 'Your Ekhaya Hub plan could not be verified'; end if;

  select count(*) into image_count from public.product_images pi
  where pi.product_id=new.product_id and (tg_op='INSERT' or pi.id<>new.id);
  if image_count >= plan_row.max_product_images then
    raise exception 'Your plan allows up to % images per product', plan_row.max_product_images;
  end if;
  return new;
end;
$$;

revoke all on function private.account_plan_code(uuid) from public, anon, authenticated;
revoke all on function private.account_average_monthly_revenue(uuid) from public, anon, authenticated;
revoke all on function private.refresh_account_revenue_gate(uuid) from public, anon, authenticated;
revoke all on function private.track_paid_order_revenue_gate() from public, anon, authenticated;
revoke all on function private.enforce_revenue_upgrade_grace() from public, anon, authenticated;
revoke all on function private.enforce_product_plan_limits() from public, anon, authenticated;
revoke all on function private.enforce_product_image_limit() from public, anon, authenticated;
