create or replace function public.get_platform_admin_overview()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if not exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.platform_role = 'admin'
  ) then
    raise exception 'Platform administrator access required' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'metrics', jsonb_build_object(
      'total_merchants', (select count(*) from public.profiles p where p.platform_role = 'merchant'),
      'total_stores', (select count(*) from public.stores),
      'published_stores', (select count(*) from public.stores s where s.status = 'published'),
      'suspended_stores', (select count(*) from public.stores s where s.status = 'suspended'),
      'active_subscriptions', (select count(*) from public.store_subscriptions ss where ss.status = 'active'),
      'past_due_subscriptions', (select count(*) from public.store_subscriptions ss where ss.status = 'past_due')
    ),
    'all_stores', coalesce((
      select jsonb_agg(to_jsonb(all_store) order by all_store.created_at desc)
      from (
        select s.id, s.name, s.slug, s.status, s.owner_user_id, s.created_at,
               p.full_name as owner_name, u.email as owner_email
        from public.stores s
        left join public.profiles p on p.id = s.owner_user_id
        left join auth.users u on u.id = s.owner_user_id
      ) all_store
    ), '[]'::jsonb),
    'merchants', coalesce((
      select jsonb_agg(to_jsonb(m) order by m.created_at desc)
      from (
        select
          p.id as user_id,
          p.full_name,
          u.email,
          p.created_at,
          coalesce(store_data.store_count, 0) as store_count,
          coalesce(store_data.stores, '[]'::jsonb) as stores,
          subscription_data.plan_code,
          subscription_data.subscription_status,
          subscription_data.current_period_end
        from public.profiles p
        left join auth.users u on u.id = p.id
        left join lateral (
          select
            count(*)::integer as store_count,
            jsonb_agg(
              jsonb_build_object(
                'id', s.id,
                'name', s.name,
                'slug', s.slug,
                'status', s.status
              ) order by s.created_at desc
            ) as stores
          from public.stores s
          where s.owner_user_id = p.id
        ) store_data on true
        left join lateral (
          select ss.plan_code, ss.status as subscription_status, ss.current_period_end
          from public.store_subscriptions ss
          where ss.user_id = p.id
          order by ss.created_at desc
          limit 1
        ) subscription_data on true
        where p.platform_role = 'merchant'
        order by p.created_at desc
        limit 50
      ) m
    ), '[]'::jsonb)
  ) into result;

  return result;
end;
$$;

revoke all on function public.get_platform_admin_overview() from public;
grant execute on function public.get_platform_admin_overview() to authenticated;

comment on function public.get_platform_admin_overview() is
  'Returns a limited platform overview to authenticated users whose profile platform_role is admin.';
