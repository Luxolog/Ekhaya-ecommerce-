-- Separate Free-plan enquiry storefronts from paid online checkout.
-- Public storefront visitors can see only the published store's plan code.
create or replace function public.get_storefront_plan(p_store_slug text)
returns text
language sql
stable
security definer
set search_path = pg_catalog, public
as $function$
  select ss.plan_code
  from public.stores s
  join public.store_subscriptions ss
    on ss.user_id = s.owner_user_id
   and ss.status in ('active','trialing')
  join public.plans p
    on p.code = ss.plan_code
   and p.is_active
  where s.slug = p_store_slug
    and s.status = 'published'
  order by ss.created_at desc
  limit 1;
$function$;
revoke all on function public.get_storefront_plan(text) from public;
grant execute on function public.get_storefront_plan(text) to anon, authenticated;

-- A checkout capability can only be issued for a store with an active paid plan.
-- The token table is already inaccessible to anon/authenticated, so this guard
-- runs inside the same transaction that creates the order and checkout token.
create or replace function private.require_paid_storefront_checkout()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $function$
begin
  if not exists (
    select 1
    from public.orders o
    join public.stores s on s.id = o.store_id
    join public.store_subscriptions ss
      on ss.user_id = s.owner_user_id
     and ss.status in ('active','trialing')
    join public.plans p
      on p.code = ss.plan_code
     and p.is_active
    where o.id = new.order_id
      and p.code <> 'free'
  ) then
    raise exception 'Online checkout is available only on an active paid plan.';
  end if;
  return new;
end;
$function$;

drop trigger if exists require_paid_storefront_checkout on public.order_checkout_tokens;
create trigger require_paid_storefront_checkout
before insert on public.order_checkout_tokens
for each row execute function private.require_paid_storefront_checkout();

-- Prevent direct public invocation of the lower-level order RPC. The server
-- uses the atomic order-plus-capability RPC with service-role credentials.
revoke all on function public.place_storefront_order(text,jsonb,jsonb,text,jsonb) from public, anon, authenticated;
grant execute on function public.place_storefront_order(text,jsonb,jsonb,text,jsonb) to service_role;

