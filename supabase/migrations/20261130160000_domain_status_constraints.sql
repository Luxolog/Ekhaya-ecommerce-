-- Enforce custom-domain entitlements at the database boundary.
-- Domain verification and live routing/SSL activation remain separate steps.
create or replace function private.enforce_custom_domain_entitlement()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_owner uuid;
  v_allowed boolean;
begin
  select owner_user_id into v_owner from public.stores where id = new.store_id;
  if v_owner is null then raise exception 'Store not found.'; end if;
  select coalesce(p.custom_domain, false) into v_allowed
  from public.store_subscriptions ss join public.plans p on p.code = ss.plan_code
  where ss.user_id = v_owner and ss.status in ('active','trialing')
  order by ss.created_at desc limit 1;
  if not coalesce(v_allowed, false) then
    raise exception 'Custom domains are available on eligible Ekhaya Hub plans.';
  end if;
  return new;
end;
$$;
drop trigger if exists enforce_custom_domain_entitlement on public.store_domains;
create trigger enforce_custom_domain_entitlement
before insert or update of store_id on public.store_domains
for each row execute function private.enforce_custom_domain_entitlement();
comment on function private.enforce_custom_domain_entitlement() is
  'Prevents stores without an eligible subscription from registering custom domains.';
