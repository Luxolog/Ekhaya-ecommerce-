-- Custom domains must not resolve until ownership, activation and TLS are all complete.
begin;

do $$
declare
  v_constraint text;
  v_definition text;
begin
  select pg_get_constraintdef(oid)
    into v_constraint
  from pg_constraint
  where conrelid = 'public.store_domains'::regclass
    and conname = 'store_domains_verification_status_check';

  if v_constraint is null or v_constraint not ilike '%active%' then
    raise exception 'Domain verification state constraint must allow the explicit active state.';
  end if;

  select pg_get_functiondef('public.resolve_store_domain(text)'::regprocedure)
    into v_definition;

  if v_definition not ilike '%verification_status = ''active''%' then
    raise exception 'Domain resolution must require explicit activation after DNS verification.';
  end if;

  if v_definition not ilike '%ssl_status = ''active''%' then
    raise exception 'Domain resolution must require active SSL.';
  end if;

  if v_definition not ilike '%status = ''published''%' then
    raise exception 'Domain resolution must remain restricted to published stores.';
  end if;

  if not has_function_privilege('anon','public.resolve_store_domain(text)','EXECUTE') then
    raise exception 'Anonymous storefront requests must be able to resolve active custom domains.';
  end if;

  if has_function_privilege('authenticated','public.resolve_store_domain(text)','EXECUTE') then
    raise exception 'Authenticated browser clients must not receive direct domain resolver execution.';
  end if;

  raise notice 'Custom domain activation and TLS routing regression checks passed.';
end;
$$;

rollback;
