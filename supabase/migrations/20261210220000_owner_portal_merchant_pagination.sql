-- Server-only, filterable and genuinely paginated Hub merchant directory.
-- Email and account state are read from auth.users without exposing auth schema access.
create or replace function public.owner_portal_merchant_page(
  p_page integer default 1,
  p_page_size integer default 25,
  p_search text default null,
  p_status text default null,
  p_plan text default null,
  p_merchant_id uuid default null
)
returns jsonb
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  with settings as (
    select
      greatest(1, least(coalesce(p_page, 1), 1000000))::integer as requested_page,
      greatest(1, least(coalesce(p_page_size, 25), 100))::integer as safe_page_size,
      nullif(trim(coalesce(p_search, '')), '') as search_term,
      nullif(trim(coalesce(p_status, '')), '') as status_filter,
      nullif(trim(coalesce(p_plan, '')), '') as plan_filter
  ),
  filtered as (
    select
      p.id as merchant_id,
      coalesce(nullif(trim(p.full_name), ''), 'Unnamed merchant') as full_name,
      u.email,
      u.email_confirmed_at,
      u.banned_until,
      u.last_sign_in_at,
      p.created_at as registered_at,
      coalesce(latest_subscription.plan_code, 'free') as plan_code,
      coalesce(latest_subscription.status, 'free') as subscription_status,
      latest_subscription.current_period_end
    from public.profiles p
    join auth.users u on u.id = p.id
    left join lateral (
      select s.plan_code, s.status, s.current_period_end
      from public.store_subscriptions s
      where s.user_id = p.id
      order by s.created_at desc, s.id desc
      limit 1
    ) latest_subscription on true
    cross join settings cfg
    where p.platform_role = 'merchant'
      and (p_merchant_id is null or p.id = p_merchant_id)
      and (
        cfg.search_term is null
        or p.full_name ilike '%' || cfg.search_term || '%'
        or coalesce(u.email, '') ilike '%' || cfg.search_term || '%'
        or p.id::text ilike '%' || cfg.search_term || '%'
      )
      and (
        cfg.status_filter is null
        or (case when u.banned_until is not null and u.banned_until > now()
                 then 'suspended' else 'active' end) = cfg.status_filter
      )
      and (cfg.plan_filter is null or coalesce(latest_subscription.plan_code, 'free') = cfg.plan_filter)
  ),
  totals as (
    select count(*)::bigint as total_count from filtered
  ),
  page_meta as (
    select
      totals.total_count,
      cfg.safe_page_size,
      least(
        cfg.requested_page,
        greatest(1, ceil(totals.total_count::numeric / cfg.safe_page_size)::integer)
      ) as effective_page
    from totals cross join settings cfg
  ),
  page_rows as (
    select filtered.*
    from filtered
    cross join page_meta
    order by filtered.registered_at desc, filtered.merchant_id desc
    limit (select safe_page_size from page_meta)
    offset ((select effective_page - 1 from page_meta) * (select safe_page_size from page_meta))
  )
  select jsonb_build_object(
    'totalCount', page_meta.total_count,
    'page', page_meta.effective_page,
    'pageSize', page_meta.safe_page_size,
    'merchants', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', page_rows.merchant_id,
        'name', page_rows.full_name,
        'email', page_rows.email,
        'emailVerified', page_rows.email_confirmed_at is not null,
        'registeredAt', page_rows.registered_at,
        'accountStatus', case
          when page_rows.banned_until is not null and page_rows.banned_until > now()
          then 'suspended' else 'active' end,
        'lastActivityAt', page_rows.last_sign_in_at,
        'plan', page_rows.plan_code,
        'subscriptionStatus', page_rows.subscription_status,
        'subscriptionPeriodEnd', page_rows.current_period_end
      ) order by page_rows.registered_at desc, page_rows.merchant_id desc)
      from page_rows
    ), '[]'::jsonb)
  )
  from page_meta;
$$;

revoke all on function public.owner_portal_merchant_page(integer, integer, text, text, text, uuid)
  from public, anon, authenticated;
grant execute on function public.owner_portal_merchant_page(integer, integer, text, text, text, uuid)
  to service_role;
