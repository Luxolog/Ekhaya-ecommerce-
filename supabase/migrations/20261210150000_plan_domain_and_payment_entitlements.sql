-- Enforce store-level domain and gateway entitlements from the current owner plan.
-- Free: offline/manual payment only; no custom domains.
-- Growth: merchant gateways allowed; no custom domains.
-- Business and Scale: merchant gateways and custom domains.

-- Make the approved domain entitlements explicit rather than relying on copied legacy rows.
update public.plans set custom_domain = false, updated_at = now() where code in ('free','growth');
update public.plans set custom_domain = true, updated_at = now() where code in ('business','scale');

create or replace function public.current_store_owner_plan(p_store_id uuid)
returns text language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select ss.plan_code
    from public.store_subscriptions ss
    join public.stores st on st.owner_user_id = ss.user_id
    where st.id = p_store_id and ss.status in ('active','trialing','past_due')
    order by case when ss.plan_code = 'free' then 1 else 0 end, ss.created_at desc limit 1
  ),'free');
$$;
revoke all on function public.current_store_owner_plan(uuid) from public;
grant execute on function public.current_store_owner_plan(uuid) to authenticated, service_role;

create or replace function public.enforce_store_domain_entitlement()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_plan_code text; v_custom_domain boolean;
begin
  v_plan_code := public.current_store_owner_plan(new.store_id);
  select p.custom_domain into v_custom_domain from public.plans p where p.code = v_plan_code and p.is_active = true;
  if coalesce(v_custom_domain,false) is not true then
    raise exception 'Custom domains are not available on the % plan. Upgrade to Business or Scale.',initcap(v_plan_code) using errcode = '42501';
  end if;
  return new;
end;
$$;
-- Remove the legacy domain trigger: it raises a generic exception and uses
-- stale subscription lookup logic. The plan-aware trigger below is authoritative.
drop trigger if exists enforce_custom_domain_entitlement on public.store_domains;
drop trigger if exists enforce_store_domain_entitlement on public.store_domains;
create trigger enforce_store_domain_entitlement
before insert or update of store_id, domain, verification_status, is_primary on public.store_domains
for each row execute function public.enforce_store_domain_entitlement();

create or replace function public.enforce_store_gateway_entitlement()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_plan_code text;
begin
  if new.provider = 'manual' then return new; end if;
  v_plan_code := public.current_store_owner_plan(new.store_id);
  if v_plan_code not in ('growth','business','scale') then
    raise exception 'Online payment gateways are not available on the Free plan. Free stores can accept offline EFT/offline payments only.' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists enforce_store_gateway_entitlement on public.payment_provider_connections;
create trigger enforce_store_gateway_entitlement
before insert or update of store_id, provider, status, secret_vault_id on public.payment_provider_connections
for each row execute function public.enforce_store_gateway_entitlement();

comment on function public.enforce_store_domain_entitlement() is 'Blocks custom domain connections and verification unless the current store owner plan includes custom_domain.';
comment on function public.enforce_store_gateway_entitlement() is 'Allows manual/offline payments on every plan; online gateways require Growth, Business or Scale.';
