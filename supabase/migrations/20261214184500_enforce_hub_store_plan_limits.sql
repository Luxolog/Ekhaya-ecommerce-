create or replace function private.enforce_account_store_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  plan_row public.plans%rowtype;
  store_count integer;
begin
  select p.* into plan_row
  from public.plans p
  where p.code=private.account_plan_code(new.owner_user_id) and p.is_active;
  if not found then raise exception 'Your Ekhaya Hub plan could not be verified'; end if;

  select count(*) into store_count
  from public.stores s
  where s.owner_user_id=new.owner_user_id;

  if store_count >= plan_row.max_stores then
    raise exception 'Your % plan allows up to % store(s)', plan_row.name, plan_row.max_stores;
  end if;
  return new;
end;
$$;
revoke all on function private.enforce_account_store_limit() from public, anon, authenticated;
drop trigger if exists enforce_account_store_limit on public.stores;
create trigger enforce_account_store_limit
before insert on public.stores
for each row execute function private.enforce_account_store_limit();
