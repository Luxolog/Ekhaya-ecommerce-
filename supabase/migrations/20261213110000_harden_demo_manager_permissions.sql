-- Harden demo merchant manager permissions.
-- Managers may customise their assigned store, but cannot transfer ownership,
-- publish the store, or change store membership / privilege assignments.

create or replace function private.is_store_admin(target_store_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.stores s
    where s.id = target_store_id
      and s.owner_user_id = (select auth.uid())
  ) or exists (
    select 1
    from public.store_members sm
    where sm.store_id = target_store_id
      and sm.user_id = (select auth.uid())
      and sm.role in ('owner', 'admin')
  );
$$;

revoke all on function private.is_store_admin(uuid) from public, anon;
grant execute on function private.is_store_admin(uuid) to authenticated, service_role;

drop policy if exists "Managers can manage memberships" on public.store_members;
drop policy if exists "Store admins can manage memberships" on public.store_members;
create policy "Store admins can manage memberships"
on public.store_members
for all
to authenticated
using (private.is_store_admin(store_id))
with check (private.is_store_admin(store_id));

create or replace function private.guard_store_manager_critical_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status
     and not private.is_store_admin(old.id) then
    raise exception 'Only the store owner or platform administrator can change publication status'
      using errcode = '42501';
  end if;

  if new.owner_user_id is distinct from old.owner_user_id
     and not private.is_store_admin(old.id) then
    -- The only manager-to-owner transition allowed is the verified demo claim
    -- RPC. The transaction-local marker alone is insufficient: also verify
    -- the caller, assigned store, unclaimed state and confirmed real email.
    if current_setting('ekhaya.demo_store_claim', true) is distinct from auth.uid()::text
       or new.owner_user_id is distinct from auth.uid()
       or not exists (
         select 1
         from private.demo_username_accounts a
         join auth.users u on u.id = a.user_id
         where a.user_id = auth.uid()
           and a.store_id = old.id
           and a.claimed_at is null
           and u.email_confirmed_at is not null
           and u.email not like '%@demo.ekhaya.invalid'
           and u.raw_app_meta_data->>'account_type' = 'demo_merchant'
       ) then
      raise exception 'Only the store owner, platform administrator, or verified demo-store claim can change ownership'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.guard_store_manager_critical_fields() from public, anon, authenticated;

drop trigger if exists guard_store_manager_critical_fields on public.stores;
create trigger guard_store_manager_critical_fields
before update of owner_user_id, status on public.stores
for each row
execute function private.guard_store_manager_critical_fields();

comment on function private.is_store_admin(uuid) is
  'True only for the store owner or a store member with owner/admin role; excludes manager.';
comment on function private.guard_store_manager_critical_fields() is
  'Prevents store managers from transferring ownership or changing publication status.';
