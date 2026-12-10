-- Owner Portal merchant pagination contract and privilege regression.
-- Run only against the disposable local Supabase CI database.
begin;

do $$
declare
  result jsonb;
  function_signature text := 'public.owner_portal_merchant_page(integer,integer,text,text,text,uuid)';
begin
  if not has_function_privilege('service_role', function_signature, 'EXECUTE') then
    raise exception 'service_role must be able to execute the owner merchant directory function.';
  end if;

  if has_function_privilege('anon', function_signature, 'EXECUTE')
     or has_function_privilege('authenticated', function_signature, 'EXECUTE') then
    raise exception 'Browser roles must not be able to execute the owner merchant directory function.';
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

  raise notice 'Owner Portal merchant pagination contract and privilege tests passed.';
end;
$$;

rollback;
