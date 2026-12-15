-- Give the verified Ekhaya platform owner unlimited store creation rights.
-- This bypass is restricted to users explicitly allow-listed in private.demo_store_admins.
-- It does not alter subscription pricing, merchant plan limits, or other users' entitlements.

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
  is_platform_owner boolean := false;
  selected_plan public.plans%rowtype;
  created_store public.stores%rowtype;
  store_count integer;
begin
  if uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  -- The owner allow-list is managed server-side and cannot be edited by merchants.
  is_platform_owner := private.is_demo_store_admin();

  if not is_platform_owner then
    select p.* into selected_plan
    from public.store_subscriptions ss
    join public.plans p on p.code = ss.plan_code
    where ss.user_id = uid and ss.status in ('active','trialing')
    order by ss.created_at desc
    limit 1;

    if not found then
      raise exception 'An active subscription is required before creating a store' using errcode = 'P0001';
    end if;

    select count(*) into store_count
    from public.stores s
    where s.owner_user_id = uid and s.status <> 'archived';

    if store_count >= selected_plan.max_stores then
      raise exception 'Your current plan store limit has been reached' using errcode = 'P0001';
    end if;
  end if;

  if length(trim(coalesce(store_name, ''))) < 2 or length(trim(store_name)) > 80 then
    raise exception 'Store name must be between 2 and 80 characters';
  end if;
  if coalesce(store_slug, '') !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     or length(store_slug) < 3 or length(store_slug) > 50 then
    raise exception 'Store URL must use 3-50 lowercase letters, numbers and hyphens';
  end if;

  insert into public.stores(owner_user_id,name,slug,description)
  values (uid, trim(store_name), lower(trim(store_slug)), nullif(trim(coalesce(store_description,'')), ''))
  returning * into created_store;

  if is_platform_owner then
    insert into public.audit_logs(store_id, actor_user_id, action, resource_type, resource_id, metadata)
    values (created_store.id, uid, 'platform_owner_store_created', 'store', created_store.id::text,
            jsonb_build_object('owner_unlimited_entitlement', true));
  end if;

  return created_store;
end;
$$;

revoke all on function public.create_store_for_current_user(text,text,text) from public, anon;
grant execute on function public.create_store_for_current_user(text,text,text) to authenticated;
