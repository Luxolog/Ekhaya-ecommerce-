-- Owner Portal merchant pagination contract and privilege regression.
-- Run only against the disposable local Supabase CI database.
begin;

do $$
declare
  result jsonb;
  first_page jsonb;
  last_page jsonb;
  function_signature text := 'public.owner_portal_merchant_page(integer,integer,text,text,text,uuid)';
begin
  if not has_function_privilege('service_role', function_signature, 'EXECUTE') then
    raise exception 'service_role must be able to execute the owner merchant directory function.';
  end if;

  if has_function_privilege('anon', function_signature, 'EXECUTE')
     or has_function_privilege('authenticated', function_signature, 'EXECUTE') then
    raise exception 'Browser roles must not be able to execute the owner merchant directory function.';
  end if;

  -- Create more than 1,000 isolated merchant fixtures to prove the endpoint
  -- can retrieve the complete directory over stable, non-overlapping pages.
  with inserted_users as (
    insert into auth.users
      (id, aud, role, email, encrypted_password, email_confirmed_at,
       raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    select
      gen_random_uuid(),
      'authenticated',
      'authenticated',
      'owner-portal-pagination-' || fixture.n || '@example.invalid',
      '',
      now(),
      '{}'::jsonb,
      '{}'::jsonb,
      now() - (fixture.n * interval '1 second'),
      now()
    from generate_series(1, 1005) as fixture(n)
    returning id, email, created_at
  )
  insert into public.profiles (id, full_name, platform_role, created_at, updated_at)
  select
    inserted_users.id,
    'Owner Portal Pagination Fixture ' || split_part(inserted_users.email, '@', 1),
    'merchant',
    inserted_users.created_at,
    now()
  from inserted_users
  on conflict (id) do update
    set full_name = excluded.full_name,
        platform_role = 'merchant',
        created_at = excluded.created_at;

  first_page := public.owner_portal_merchant_page(
    1, 100, 'Owner Portal Pagination Fixture', 'active', 'free', null
  );
  last_page := public.owner_portal_merchant_page(
    11, 100, 'Owner Portal Pagination Fixture', 'active', 'free', null
  );

  if (first_page->>'totalCount')::bigint <> 1005
     or (last_page->>'totalCount')::bigint <> 1005 then
    raise exception 'Directory pagination did not count all 1,005 fixture merchants.';
  end if;
  if jsonb_array_length(first_page->'merchants') <> 100
     or jsonb_array_length(last_page->'merchants') <> 5 then
    raise exception 'Directory pagination returned incorrect page sizes for 1,005 merchants.';
  end if;
  if exists (
    select 1
    from jsonb_array_elements(first_page->'merchants') as first_row
    join jsonb_array_elements(last_page->'merchants') as last_row
      on first_row->>'id' = last_row->>'id'
  ) then
    raise exception 'Directory pagination duplicated merchant records across pages.';
  end if;

  result := public.owner_portal_merchant_page(
    0, 1000, 'owner-portal-pagination-regression-no-match-9f31a7', null, null, null
  );

  if jsonb_typeof(result->'merchants') <> 'array' then
    raise exception 'Merchant directory must always return a merchants array.';
  end if;
  if (result->>'totalCount')::bigint <> 0 then
    raise exception 'Unique regression search unexpectedly returned merchant records.';
  end if;
  if (result->>'page')::integer <> 1 then
    raise exception 'Page numbers below one must be normalized to page one.';
  end if;
  if (result->>'pageSize')::integer <> 100 then
    raise exception 'Merchant directory page size must be capped at 100.';
  end if;

  raise notice 'Owner Portal merchant pagination passed with 1,005 fixtures and role restrictions.';
end;
$$;

rollback;
