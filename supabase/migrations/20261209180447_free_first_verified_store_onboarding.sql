-- Align new merchant onboarding with the Free-first commercial model.
-- Existing paid and trial subscriptions are preserved; only new signups default to Free.

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.profiles(id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;

  if not exists (select 1 from public.plans where code = 'free' and is_active) then
    raise exception 'Free plan is not configured';
  end if;

  insert into public.store_subscriptions(user_id,plan_code,status,billing_provider,current_period_start)
  select new.id,'free','active','manual',now()
  where not exists (
    select 1 from public.store_subscriptions ss
    where ss.user_id=new.id and ss.status in ('active','trialing')
  );
  return new;
end;
$function$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

create or replace function public.create_store_for_current_user(
  store_name text,
  store_slug text,
  store_description text default null
)
returns public.stores
language plpgsql
security definer
set search_path = ''
as $function$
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

  select u.email_confirmed_at into confirmed_at
  from auth.users u
  where u.id = uid
  for update;

  if confirmed_at is null then
    raise exception 'Verify your email address before creating a store' using errcode = '42501';
  end if;

  perform public.process_my_trial_expiry();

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
$function$;

revoke all on function public.create_store_for_current_user(text,text,text) from public, anon;
grant execute on function public.create_store_for_current_user(text,text,text) to authenticated;

-- A verified TXT record is not sufficient: only SSL-active domains are routable.
create or replace function public.resolve_store_domain(p_domain text)
returns text
language sql
stable
security definer
set search_path = 'public'
as $function$
  select s.slug
  from public.store_domains d
  join public.stores s on s.id = d.store_id
  where d.domain = lower(trim(p_domain))
    and d.verification_status = 'verified'
    and d.ssl_status = 'active'
    and s.status = 'published'
  limit 1;
$function$;

-- This legacy RPC returns every published store's shipping settings and is unused by the current app.
revoke all on function public.get_storefront_shipping_settings() from public, anon, authenticated;
grant execute on function public.get_storefront_shipping_settings() to service_role;

-- Public enquiry creation must go through the rate-limited SECURITY DEFINER RPC.
revoke insert on table public.store_enquiries from anon, authenticated;
