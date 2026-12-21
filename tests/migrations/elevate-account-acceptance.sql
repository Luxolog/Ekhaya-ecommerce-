\set ON_ERROR_STOP on
-- Signup metadata provisions an independent Elevate profile, without store records.
insert into auth.users (id, raw_user_meta_data)
values ('10000000-0000-4000-8000-000000000001', '{"signup_journey":"elevate"}')
on conflict (id) do nothing;
do $$
begin
  if not exists (
    select 1 from public.elevate_accounts
    where user_id = '10000000-0000-4000-8000-000000000001'
      and onboarding_status = 'profile_pending'
      and website_platform = 'not_connected'
  ) then
    raise exception 'Elevate signup did not provision the expected profile';
  end if;
end
$$;
-- Digital signup must not automatically provision an Elevate account.
insert into auth.users (id, raw_user_meta_data)
values ('10000000-0000-4000-8000-000000000002', '{"signup_journey":"digital"}')
on conflict (id) do nothing;
do $$
begin
  if exists (select 1 from public.elevate_accounts where user_id = '10000000-0000-4000-8000-000000000002') then
    raise exception 'Digital signup incorrectly provisioned Elevate profile';
  end if;
end
$$;
-- Owner may create/update their own profile under RLS; another user cannot see it.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
update public.elevate_accounts
set business_name = 'Test business', website_platform = 'wordpress',
    website_url = 'https://example.test', onboarding_status = 'connection_pending'
where user_id = auth.uid();
do $$
begin
  if not exists (select 1 from public.elevate_accounts where user_id = auth.uid() and business_name = 'Test business') then
    raise exception 'Owner update was denied or did not persist';
  end if;
end
$$;
commit;
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
do $$
begin
  if exists (select 1 from public.elevate_accounts where user_id = '10000000-0000-4000-8000-000000000001') then
    raise exception 'Cross-user RLS isolation failed';
  end if;
end
$$;
rollback;
