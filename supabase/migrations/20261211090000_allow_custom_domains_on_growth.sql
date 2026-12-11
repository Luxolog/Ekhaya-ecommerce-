-- Growth includes custom-domain support.
-- Keep this entitlement explicit even though earlier catalogue migrations
-- contained the obsolete rule that restricted custom domains to Business/Scale.

update public.plans
set custom_domain = true,
    updated_at = now()
where code = 'growth';

create or replace function public.enforce_store_domain_entitlement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan_code text;
  v_custom_domain boolean;
begin
  v_plan_code := public.current_store_owner_plan(new.store_id);

  select p.custom_domain
    into v_custom_domain
  from public.plans p
  where p.code = v_plan_code
    and p.is_active = true;

  if coalesce(v_custom_domain, false) is not true then
    raise exception 'Custom domains are not available on the % plan. Upgrade to Growth, Business or Scale.',
      initcap(v_plan_code)
      using errcode = '42501';
  end if;

  return new;
end;
$$;

comment on function public.enforce_store_domain_entitlement() is
  'Allows custom domains on Growth, Business and Scale; blocks Free.';
