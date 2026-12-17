-- Central Ekhaya owner access across merchant workspaces.
-- Identity is restricted to the verified allowlisted owner account.

create or replace function private.is_ekhaya_platform_owner(target_user_id uuid)
returns boolean
language sql stable security definer set search_path to ''
as $function$
  select exists (
    select 1 from auth.users u
    where u.id = target_user_id
      and lower(u.email) = lower('luxolog@ekhayatech.co.za')
      and u.email_confirmed_at is not null
  );
$function$;

create or replace function public.is_store_member(target_store_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select private.is_ekhaya_platform_owner((select auth.uid()))
    or exists (select 1 from public.stores s where s.id = target_store_id and s.owner_user_id = (select auth.uid()))
    or exists (select 1 from public.store_members sm where sm.store_id = target_store_id and sm.user_id = (select auth.uid()));
$$;

create or replace function public.is_store_manager(target_store_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select private.is_ekhaya_platform_owner((select auth.uid()))
    or exists (select 1 from public.stores s where s.id = target_store_id and s.owner_user_id = (select auth.uid()))
    or exists (select 1 from public.store_members sm where sm.store_id = target_store_id and sm.user_id = (select auth.uid()) and sm.role in ('owner','admin','manager'));
$$;

drop policy if exists "Users can view own subscriptions" on public.store_subscriptions;
create policy "Users and platform owner can view subscriptions"
on public.store_subscriptions for select to authenticated
using (user_id = (select auth.uid()) or private.is_ekhaya_platform_owner((select auth.uid())));

-- Platform owner may create/manage stores centrally, while merchant policies remain intact.
drop policy if exists "Store owners can create stores" on public.stores;
create policy "Store owners and platform owner can create stores"
on public.stores for insert to authenticated
with check (owner_user_id = (select auth.uid()) or private.is_ekhaya_platform_owner((select auth.uid())));

drop policy if exists "Store owners can delete draft stores" on public.stores;
create policy "Store owners and platform owner can delete draft stores"
on public.stores for delete to authenticated
using ((owner_user_id = (select auth.uid()) and status = 'draft') or private.is_ekhaya_platform_owner((select auth.uid())));

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users and platform owner can read profiles"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or private.is_ekhaya_platform_owner((select auth.uid())));

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users and platform owner can update profiles"
on public.profiles for update to authenticated
using (id = (select auth.uid()) or private.is_ekhaya_platform_owner((select auth.uid())))
with check (id = (select auth.uid()) or private.is_ekhaya_platform_owner((select auth.uid())));
