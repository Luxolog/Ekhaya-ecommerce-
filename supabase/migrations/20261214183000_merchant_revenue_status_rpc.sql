create or replace function public.get_my_plan_revenue_status()
returns table(
  plan_code text,
  average_monthly_revenue_zar numeric,
  revenue_limit_zar numeric,
  exceeded_at timestamptz,
  grace_ends_at timestamptz,
  upgrade_required boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  current_plan text;
  average_revenue numeric(12,2);
  revenue_limit numeric(12,2);
  first_exceeded timestamptz;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;
  current_plan := private.account_plan_code(current_user_id);
  average_revenue := private.account_average_monthly_revenue(current_user_id);
  select p.monthly_revenue_limit_zar into revenue_limit
  from public.plans p where p.code=current_plan and p.is_active;
  perform private.refresh_account_revenue_gate(current_user_id);
  select g.exceeded_at into first_exceeded
  from public.plan_revenue_gates g where g.user_id=current_user_id;

  return query select
    current_plan,
    coalesce(average_revenue,0),
    revenue_limit,
    first_exceeded,
    case when first_exceeded is null then null else first_exceeded + interval '7 days' end,
    (revenue_limit is not null and coalesce(average_revenue,0)>revenue_limit
      and first_exceeded is not null and first_exceeded <= now()-interval '7 days');
end;
$$;
revoke all on function public.get_my_plan_revenue_status() from public, anon;
grant execute on function public.get_my_plan_revenue_status() to authenticated;
