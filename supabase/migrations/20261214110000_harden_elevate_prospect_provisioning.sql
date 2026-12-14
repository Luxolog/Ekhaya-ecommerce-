-- Harden Elevate-to-Hub provisioning against expired plans and concurrent store creation.
-- This migration is review-only until separately approved for the Hub database.

create or replace function public.provision_elevate_prospect_store(
  p_conversion_id uuid,
  p_auth_user_id uuid
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  conversion_row public.elevate_prospect_conversions%rowtype;
  selected_plan public.plans%rowtype;
  created_store public.stores%rowtype;
  verified_at timestamptz;
  store_count integer;
  base_slug text;
  final_slug text;
begin
  if current_user <> 'service_role' then
    raise exception 'Service role required' using errcode = '42501';
  end if;

  select * into conversion_row
  from public.elevate_prospect_conversions
  where id = p_conversion_id
  for update;

  if not found then
    raise exception 'Conversion not found' using errcode = 'P0002';
  end if;

  if conversion_row.provisioned_store_id is not null then
    select * into created_store from public.stores where id = conversion_row.provisioned_store_id;
    return jsonb_build_object('status','provisioned','storeId',created_store.id,'slug',created_store.slug,'idempotent',true);
  end if;

  if conversion_row.status in ('rejected','failed') then
    raise exception 'Conversion is not eligible for provisioning' using errcode = 'P0001';
  end if;

  select u.email_confirmed_at into verified_at
  from auth.users u
  where u.id = p_auth_user_id
    and lower(u.email) = lower(conversion_row.merchant_email)
  for update;

  if not found or verified_at is null then
    update public.elevate_prospect_conversions
      set status = 'awaiting_email_verification',
          matched_auth_user_id = p_auth_user_id,
          failure_code = 'email_not_verified'
      where id = p_conversion_id;
    return jsonb_build_object('status','awaiting_email_verification');
  end if;

  -- Acquire the same per-user lock used by normal store creation BEFORE
  -- reading the plan and quota, then lock the selected subscription row.
  perform pg_advisory_xact_lock(hashtextextended(p_auth_user_id::text, 0));

  select p.* into selected_plan
  from public.store_subscriptions ss
  join public.plans p on p.code = ss.plan_code and p.is_active = true
  where ss.user_id = p_auth_user_id
    and ss.status in ('active','trialing')
    and (ss.current_period_end is null or ss.current_period_end > now())
  order by ss.created_at desc
  limit 1
  for update of ss;

  if not found then
    update public.elevate_prospect_conversions
      set status = 'awaiting_subscription',
          matched_auth_user_id = p_auth_user_id,
          failure_code = 'eligible_subscription_required'
      where id = p_conversion_id;
    return jsonb_build_object('status','awaiting_subscription');
  end if;

  select count(*) into store_count
  from public.stores s
  where s.owner_user_id = p_auth_user_id and s.status <> 'archived';

  if store_count >= selected_plan.max_stores then
    update public.elevate_prospect_conversions
      set status = 'awaiting_subscription',
          matched_auth_user_id = p_auth_user_id,
          failure_code = 'plan_store_limit_reached'
      where id = p_conversion_id;
    return jsonb_build_object('status','awaiting_subscription','reason','plan_store_limit_reached');
  end if;

  base_slug := trim(both '-' from regexp_replace(lower(conversion_row.business_name), '[^a-z0-9]+', '-', 'g'));
  if base_slug = '' then base_slug := 'store'; end if;
  final_slug := left(base_slug, 45) || '-' || left(replace(p_conversion_id::text,'-',''), 8);

  insert into public.stores(owner_user_id,name,slug,description,status)
  values (p_auth_user_id, conversion_row.business_name, final_slug, conversion_row.business_description, 'draft')
  returning * into created_store;

  insert into public.store_members(store_id,user_id,role)
  values (created_store.id,p_auth_user_id,'owner')
  on conflict (store_id,user_id) do nothing;

  update public.elevate_prospect_conversions
    set status = 'provisioned',
        matched_auth_user_id = p_auth_user_id,
        provisioned_store_id = created_store.id,
        failure_code = null
    where id = p_conversion_id;

  insert into public.audit_logs(store_id,actor_user_id,action,resource_type,resource_id,metadata)
  values (
    created_store.id,
    p_auth_user_id,
    'elevate.prospect_store_provisioned',
    'elevate_prospect_conversion',
    p_conversion_id::text,
    jsonb_build_object('sourceSystem',conversion_row.source_system,'sourceProspectId',conversion_row.source_prospect_id)
  );

  return jsonb_build_object('status','provisioned','storeId',created_store.id,'slug',created_store.slug,'idempotent',false);
end;
$$;

revoke all on function public.provision_elevate_prospect_store(uuid,uuid) from public, anon, authenticated;
grant execute on function public.provision_elevate_prospect_store(uuid,uuid) to service_role;
