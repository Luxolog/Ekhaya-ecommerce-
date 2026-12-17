-- Recognise the verified Ekhaya Technologies platform-owner account in store quota enforcement.
-- This bypass is intentionally narrow: it affects store-count enforcement only.

create or replace function private.is_ekhaya_platform_owner(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select exists (
    select 1
    from auth.users u
    where u.id = target_user_id
      and lower(u.email) = lower('luxolog@ekhayatech.co.za')
      and u.email_confirmed_at is not null
  );
$function$;

create or replace function private.enforce_account_store_limit()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  plan_row public.plans%rowtype;
  store_count integer;
begin
  -- Platform owner must not be constrained by an ordinary merchant plan.
  if private.is_ekhaya_platform_owner(new.owner_user_id) or private.is_demo_store_admin() then
    return new;
  end if;

  select p.* into plan_row
  from public.plans p
  where p.code = private.account_plan_code(new.owner_user_id) and p.is_active;

  if not found then
    raise exception 'Your Ekhaya Hub plan could not be verified';
  end if;

  select count(*) into store_count
  from public.stores s
  where s.owner_user_id = new.owner_user_id;

  if store_count >= plan_row.max_stores then
    raise exception 'Your % plan allows up to % store(s)', plan_row.name, plan_row.max_stores;
  end if;
  return new;
end;
$function$;
