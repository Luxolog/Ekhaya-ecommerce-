create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
  insert into public.profiles(id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  if exists (select 1 from public.plans where code = 'business' and is_active) then
    insert into public.store_subscriptions(user_id,plan_code,status,billing_provider,current_period_start,current_period_end)
    values (new.id,'business','trialing','manual',now(),now() + interval '14 days')
    on conflict do nothing;
  end if;
  return new;
end;
$function$;

create or replace function public.process_my_trial_expiry()
returns void language plpgsql security definer set search_path = ''
as $function$
declare
  uid uuid := auth.uid();
  expired_count integer := 0;
begin
  if uid is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  update public.store_subscriptions
  set status='expired',updated_at=now()
  where user_id=uid and status='trialing'
    and current_period_end is not null and current_period_end <= now();
  get diagnostics expired_count = row_count;

  if expired_count > 0 then
    with ranked as (
      select p.id,row_number() over(order by p.created_at,p.id) as position
      from public.products p join public.stores s on s.id=p.store_id
      where s.owner_user_id=uid
    )
    update public.products p
    set status=case when ranked.position>5 then 'draft' else p.status end,
        metadata=case when ranked.position>5
          then coalesce(p.metadata,'{}'::jsonb)||jsonb_build_object('plan_locked',true)
          else coalesce(p.metadata,'{}'::jsonb)-'plan_locked' end,
        updated_at=now()
    from ranked where ranked.id=p.id;

    insert into public.store_subscriptions(user_id,plan_code,status,billing_provider,current_period_start)
    select uid,'free','active','manual',now()
    where not exists(select 1 from public.store_subscriptions where user_id=uid and status='active');
  end if;
end;
$function$;
revoke all on function public.process_my_trial_expiry() from public,anon;
grant execute on function public.process_my_trial_expiry() to authenticated;

create or replace function public.create_store_for_current_user(store_name text,store_slug text,store_description text default null)
returns public.stores language plpgsql security definer set search_path=''
as $function$
declare
  uid uuid:=auth.uid();
  selected_plan public.plans%rowtype;
  created_store public.stores%rowtype;
  store_count integer;
begin
  if uid is null then raise exception 'Authentication required' using errcode='28000'; end if;
  perform public.process_my_trial_expiry();

  select p.* into selected_plan
  from public.store_subscriptions ss join public.plans p on p.code=ss.plan_code
  where ss.user_id=uid and ss.status in ('active','trialing')
    and (ss.status='active' or ss.current_period_end is null or ss.current_period_end>now())
    and p.is_active order by ss.created_at desc limit 1;

  if not found then select p.* into selected_plan from public.plans p where p.code='free' and p.is_active; end if;
  if not found then raise exception 'No active plan is configured' using errcode='P0001'; end if;

  select count(*) into store_count from public.stores s where s.owner_user_id=uid and s.status<>'archived';
  if store_count>=selected_plan.max_stores then raise exception 'Your current plan store limit has been reached' using errcode='P0001'; end if;

  insert into public.stores(owner_user_id,name,slug,description)
  values(uid,trim(store_name),lower(trim(store_slug)),store_description)
  returning * into created_store;

  if not exists(select 1 from public.store_subscriptions where user_id=uid and status in ('active','trialing')
    and (status='active' or current_period_end is null or current_period_end>now())) then
    insert into public.store_subscriptions(user_id,plan_code,status,billing_provider,current_period_start)
    values(uid,'free','active','manual',now());
  end if;
  return created_store;
end;
$function$;
revoke all on function public.create_store_for_current_user(text,text,text) from public,anon;
grant execute on function public.create_store_for_current_user(text,text,text) to authenticated;

create or replace function private.enforce_product_plan_limits()
returns trigger language plpgsql security definer set search_path=''
as $function$
declare owner_id uuid; plan_row public.plans%rowtype; product_count integer; digital_count integer;
begin
  if tg_op='UPDATE' and new.store_id=old.store_id and new.product_type=old.product_type then return new; end if;
  select s.owner_user_id into owner_id from public.stores s where s.id=new.store_id;
  if owner_id is null then raise exception 'Store not found'; end if;
  select p.* into plan_row from public.store_subscriptions ss join public.plans p on p.code=ss.plan_code
  where ss.user_id=owner_id and ss.status in ('active','trialing')
    and (ss.status='active' or ss.current_period_end is null or ss.current_period_end>now())
    and p.is_active order by ss.created_at desc limit 1;
  if not found then select p.* into plan_row from public.plans p where p.code='free' and p.is_active; end if;
  if not found then raise exception 'No active plan is configured'; end if;
  select count(*) into product_count from public.products p join public.stores s on s.id=p.store_id
  where s.owner_user_id=owner_id and (tg_op='INSERT' or p.id<>new.id);
  if product_count>=plan_row.max_products then raise exception 'Your plan allows up to % products across your stores',plan_row.max_products; end if;
  if new.product_type='digital' then
    select count(*) into digital_count from public.products p join public.stores s on s.id=p.store_id
    where s.owner_user_id=owner_id and p.product_type='digital' and (tg_op='INSERT' or p.id<>new.id);
    if digital_count>=plan_row.max_digital_products then raise exception 'Your plan allows up to % digital products across your stores',plan_row.max_digital_products; end if;
  end if;
  return new;
end;
$function$;
revoke all on function private.enforce_product_plan_limits() from public,anon,authenticated;

create or replace function private.enforce_product_image_limit()
returns trigger language plpgsql security definer set search_path=''
as $function$
declare owner_id uuid; plan_row public.plans%rowtype; image_count integer;
begin
  if tg_op='UPDATE' and new.product_id=old.product_id and new.store_id=old.store_id then return new; end if;
  select s.owner_user_id into owner_id from public.stores s where s.id=new.store_id;
  if owner_id is null then raise exception 'Store not found'; end if;
  select p.* into plan_row from public.store_subscriptions ss join public.plans p on p.code=ss.plan_code
  where ss.user_id=owner_id and ss.status in ('active','trialing')
    and (ss.status='active' or ss.current_period_end is null or ss.current_period_end>now())
    and p.is_active order by ss.created_at desc limit 1;
  if not found then select p.* into plan_row from public.plans p where p.code='free' and p.is_active; end if;
  if not found then raise exception 'No active plan is configured'; end if;
  select count(*) into image_count from public.product_images pi
  where pi.product_id=new.product_id and (tg_op='INSERT' or pi.id<>new.id);
  if image_count>=plan_row.max_product_images then raise exception 'Your plan allows up to % images per product',plan_row.max_product_images; end if;
  return new;
end;
$function$;
revoke all on function private.enforce_product_image_limit() from public,anon,authenticated;

drop policy if exists "Managers can update products" on public.products;
drop policy if exists "Managers can update unlocked products" on public.products;
create policy "Managers can update unlocked products" on public.products for update to authenticated
using (private.is_store_manager(store_id) and coalesce(metadata->>'plan_locked','false')<>'true')
with check (private.is_store_manager(store_id) and coalesce(metadata->>'plan_locked','false')<>'true');
drop policy if exists "Managers can delete products" on public.products;
drop policy if exists "Managers can delete unlocked products" on public.products;
create policy "Managers can delete unlocked products" on public.products for delete to authenticated
using (private.is_store_manager(store_id) and coalesce(metadata->>'plan_locked','false')<>'true');

