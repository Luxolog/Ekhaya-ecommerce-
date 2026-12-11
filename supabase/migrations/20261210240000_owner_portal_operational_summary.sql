-- Exact server-only operational counts for the Owner Portal.
-- Aggregates auth verification and confirmed subscription revenue without row caps.
create or replace function public.owner_portal_operational_summary()
returns jsonb
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select jsonb_build_object(
    'merchantCounts', jsonb_build_object(
      'total', (
        select count(*) from public.profiles p
        where p.platform_role = 'merchant'
      ),
      'verified', (
        select count(*)
        from public.profiles p
        join auth.users u on u.id = p.id
        where p.platform_role = 'merchant'
          and u.email_confirmed_at is not null
      ),
      'unverified', (
        select count(*)
        from public.profiles p
        join auth.users u on u.id = p.id
        where p.platform_role = 'merchant'
          and u.email_confirmed_at is null
      ),
      'active', (
        select count(*)
        from public.profiles p
        join auth.users u on u.id = p.id
        where p.platform_role = 'merchant'
          and (u.banned_until is null or u.banned_until <= now())
      ),
      'suspended', (
        select count(*)
        from public.profiles p
        join auth.users u on u.id = p.id
        where p.platform_role = 'merchant'
          and u.banned_until > now()
      )
    ),
    'subscriptionPayments', (
      select jsonb_build_object(
        'succeededCount', count(*) filter (where payment.status = 'succeeded'),
        'pendingCount', count(*) filter (where payment.status = 'pending'),
        'failedCount', count(*) filter (where payment.status = 'failed'),
        'confirmedRevenueZar', coalesce(
          sum(payment.amount) filter (where payment.status = 'succeeded' and payment.currency = 'ZAR'),
          0
        )
      )
      from public.platform_subscription_payments payment
    )
  );
$$;

revoke all on function public.owner_portal_operational_summary() from public, anon, authenticated;
grant execute on function public.owner_portal_operational_summary() to service_role;
