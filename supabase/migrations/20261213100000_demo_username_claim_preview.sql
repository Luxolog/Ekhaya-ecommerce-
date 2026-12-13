-- Demo merchant usernames, private preview access and verified ownership claim.
-- This migration is additive: existing demo stores and merchant accounts are preserved.

create table if not exists private.demo_username_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  store_id uuid not null unique references public.stores(id) on delete cascade,
  username text not null unique,
  auth_email text not null unique,
  created_by uuid not null references auth.users(id) on delete restrict,
  claimed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint demo_username_format check (username ~ '^[a-z0-9][a-z0-9._-]{2,29}$')
);
revoke all on private.demo_username_accounts from public, anon, authenticated;

create table if not exists private.demo_preview_tokens (
  token_hash text primary key,
  store_id uuid not null references public.stores(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
revoke all on private.demo_preview_tokens from public, anon, authenticated;

create or replace function public.resolve_demo_username(p_username text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare v_email text;
begin
  if p_username is null or length(trim(p_username)) < 3 or length(trim(p_username)) > 30 then
    return null;
  end if;
  select a.auth_email into v_email
  from private.demo_username_accounts a
  where lower(a.username) = lower(trim(p_username))
    and a.claimed_at is null;
  return v_email;
end;
$$;
revoke all on function public.resolve_demo_username(text) from public, anon, authenticated;
grant execute on function public.resolve_demo_username(text) to service_role;

create or replace function public.register_demo_username(
  p_store_id uuid,
  p_user_id uuid,
  p_username text,
  p_auth_email text,
  p_created_by uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from private.demo_store_admins a where a.user_id = p_created_by) then
    raise exception 'Not authorised' using errcode = '42501';
  end if;
  if p_username !~ '^[a-z0-9][a-z0-9._-]{2,29}$' then
    raise exception 'Username must be 3-30 characters using letters, numbers, dot, underscore or hyphen';
  end if;
  if not exists (
    select 1 from public.demo_store_registry d
    where d.store_id = p_store_id and d.status = 'active'
      and d.demo_user_id is null
  ) then
    raise exception 'This demo store is unavailable for account setup';
  end if;
  insert into private.demo_username_accounts(user_id, store_id, username, auth_email, created_by)
  values (p_user_id, p_store_id, lower(p_username), p_auth_email, p_created_by);
  update public.demo_store_registry
  set demo_user_id = p_user_id, updated_at = now()
  where store_id = p_store_id;

  -- Give the prospect a real working store workspace during evaluation.
  -- Manager access is scoped to this store; publishing remains owner-only in the API.
  insert into public.store_members(store_id, user_id, role, invited_by)
  values (p_store_id, p_user_id, 'manager', p_created_by)
  on conflict (store_id, user_id) do update set role = 'manager';

  -- Retain the platform owner as an administrator throughout the evaluation.
  insert into public.store_members(store_id, user_id, role, invited_by)
  values (p_store_id, p_created_by, 'admin', p_created_by)
  on conflict (store_id, user_id) do update set role = 'admin';
end;
$$;
revoke all on function public.register_demo_username(uuid,uuid,text,text,uuid) from public, anon, authenticated;
grant execute on function public.register_demo_username(uuid,uuid,text,text,uuid) to service_role;

create or replace function public.claim_demo_store_after_email_verification()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_store_id uuid;
  v_email text;
  v_full_name text;
  v_phone text;
begin
  if v_uid is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  select u.email into v_email from auth.users u
  where u.id = v_uid and u.email_confirmed_at is not null;
  if v_email is null or v_email like '%@demo.ekhaya.invalid' then
    raise exception 'Verify your business email before claiming this store';
  end if;

  select a.store_id into v_store_id
  from private.demo_username_accounts a
  join public.demo_store_registry d on d.store_id = a.store_id
  where a.user_id = v_uid and a.claimed_at is null and d.status = 'active'
  for update of a;

  if v_store_id is null then raise exception 'No active demo-store claim is available'; end if;

  select nullif(trim(u.raw_user_meta_data->>'full_name'), ''), nullif(trim(u.raw_user_meta_data->>'phone'), '')
    into v_full_name, v_phone from auth.users u where u.id = v_uid;

  -- Permit the ownership guard to distinguish this verified claim RPC from
  -- an ordinary manager-issued store update. The trigger independently checks
  -- the authenticated user, assigned store, unclaimed state and verified email.
  perform set_config('ekhaya.demo_store_claim', v_uid::text, true);

  update public.stores set owner_user_id = v_uid, updated_at = now()
  where id = v_store_id;
  insert into public.store_members(store_id, user_id, role, invited_by)
  values (v_store_id, v_uid, 'owner', v_uid)
  on conflict (store_id, user_id) do update set role = 'owner';
  insert into public.profiles(id, full_name, phone)
  values (v_uid, v_full_name, v_phone)
  on conflict (id) do update set full_name = excluded.full_name, phone = excluded.phone, updated_at = now();
  update private.demo_username_accounts set claimed_at = now()
  where user_id = v_uid;
  update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) - 'account_type'
  where id = v_uid;
  update public.demo_store_registry set status = 'converted', updated_at = now()
  where store_id = v_store_id;
  insert into public.store_subscriptions(user_id, plan_code, status, billing_provider)
  values (v_uid, 'free', 'active', 'manual')
  on conflict do nothing;
  insert into public.audit_logs(store_id, actor_user_id, action, resource_type, resource_id, metadata)
  values (v_store_id, v_uid, 'demo_store_claimed', 'store', v_store_id::text,
          jsonb_build_object('email_verified', true));
  return v_store_id;
end;
$$;
revoke all on function public.claim_demo_store_after_email_verification() from public, anon;
grant execute on function public.claim_demo_store_after_email_verification() to authenticated;

create or replace function public.create_demo_preview_token(
  p_token_hash text, p_store_id uuid, p_created_by uuid, p_expires_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from private.demo_store_admins a where a.user_id = p_created_by) then
    raise exception 'Not authorised' using errcode = '42501';
  end if;
  if p_expires_at <= now() or p_expires_at > now() + interval '14 days' then
    raise exception 'Preview expiry must be within 14 days';
  end if;
  if not exists (
    select 1 from public.demo_store_registry d
    where d.store_id = p_store_id and d.status = 'active'
  ) then raise exception 'Active demo store not found'; end if;
  insert into private.demo_preview_tokens(token_hash,store_id,created_by,expires_at)
  values (p_token_hash,p_store_id,p_created_by,p_expires_at);
end;
$$;
revoke all on function public.create_demo_preview_token(text,uuid,uuid,timestamptz) from public, anon, authenticated;
grant execute on function public.create_demo_preview_token(text,uuid,uuid,timestamptz) to service_role;

create or replace function public.resolve_demo_preview_token(p_token_hash text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select t.store_id
  from private.demo_preview_tokens t
  join public.demo_store_registry d on d.store_id = t.store_id
  where t.token_hash = p_token_hash
    and t.revoked_at is null and t.expires_at > now()
    and d.status = 'active'
  limit 1;
$$;
revoke all on function public.resolve_demo_preview_token(text) from public;
grant execute on function public.resolve_demo_preview_token(text) to anon, authenticated;
