-- Fix staging store creation: remove a call to a missing legacy trial-expiry RPC.
-- Expired trials are already excluded by the subscription query below; users without
-- an eligible subscription safely fall back to the active Free plan.
-- Forward-only: preserve existing users, subscriptions, stores and merchant data.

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
  confirmed_at timestamptz;
  selected_plan public.plans%rowtype;
  created_store public.stores%rowtype;
  store_count integer;
begin
  if uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));

  select u.email_confirmed_at into confirmed_at
  from auth.users u
  where u.id = uid
  for update;

  if confirmed_at is null then
    raise exception 'Verify your email address before creating a store' using errcode = '42501';
  end if;

  -- Expired trials are excluded by the subscription selection below.
  -- Do not call the retired process_my_trial_expiry() function.

  select p.* into selected_plan
  from public.store_subscriptions ss
  join public.plans p on p.code = ss.plan_code
  where ss.user_id = uid
    and ss.status in ('active','trialing')
    and (ss.status = 'active' or ss.current_period_end is null or ss.current_period_end > now())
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

    insert into public.store_subscriptions(user_id,plan_code,status,billing_provider,current_period_start)
    values(uid,'free','active','manual',now());
  end if;

  select count(*) into store_count
  from public.stores s
  where s.owner_user_id = uid and s.status <> 'archived';

  if store_count >= selected_plan.max_stores then
    raise exception 'Your current plan store limit has been reached' using errcode = 'P0001';
  end if;

  insert into public.stores(owner_user_id,name,slug,description)
  values(uid,trim(store_name),lower(trim(store_slug)),nullif(trim(store_description),''))
  returning * into created_store;

  return created_store;
end;
$$;

revoke all on function public.create_store_for_current_user(text,text,text) from public, anon;
grant execute on function public.create_store_for_current_user(text,text,text) to authenticated;
