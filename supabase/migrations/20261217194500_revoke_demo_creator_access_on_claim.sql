-- Revoke the temporary demo creator's store membership when a verified merchant claims ownership.
-- The creator remains a platform demo administrator, but loses access to this converted merchant store.

create or replace function public.claim_demo_store_after_email_verification()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_store_id uuid;
  v_created_by uuid;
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

  select a.store_id, d.created_by into v_store_id, v_created_by
  from private.demo_username_accounts a
  join public.demo_store_registry d on d.store_id = a.store_id
  where a.user_id = v_uid and a.claimed_at is null and d.status = 'active'
  for update of a;

  if v_store_id is null then raise exception 'No active demo-store claim is available'; end if;

  select nullif(trim(u.raw_user_meta_data->>'full_name'), ''), nullif(trim(u.raw_user_meta_data->>'phone'), '')
    into v_full_name, v_phone from auth.users u where u.id = v_uid;

  perform set_config('ekhaya.demo_store_claim', v_uid::text, true);

  update public.stores set owner_user_id = v_uid, updated_at = now()
  where id = v_store_id;
  insert into public.store_members(store_id, user_id, role, invited_by)
  values (v_store_id, v_uid, 'owner', v_uid)
  on conflict (store_id, user_id) do update set role = 'owner';

  -- The former demo creator should no longer retain per-store manager/admin access.
  if v_created_by is not null and v_created_by <> v_uid then
    delete from public.store_members where store_id = v_store_id and user_id = v_created_by;
  end if;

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
          jsonb_build_object('email_verified', true, 'former_demo_creator_membership_revoked', true));
  return v_store_id;
end;
$$;
revoke all on function public.claim_demo_store_after_email_verification() from public, anon;
grant execute on function public.claim_demo_store_after_email_verification() to authenticated;
