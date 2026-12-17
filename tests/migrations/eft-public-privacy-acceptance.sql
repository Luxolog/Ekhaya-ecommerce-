-- M1 regression test: anonymous role must never read merchant EFT banking data.
do $$
declare
  exposed_columns text[];
begin
  if has_table_privilege('anon','public.store_eft_settings','SELECT')
     or has_column_privilege('anon','public.store_eft_settings','bank_name','SELECT')
     or has_column_privilege('anon','public.store_eft_settings','account_name','SELECT')
     or has_column_privilege('anon','public.store_eft_settings','account_number','SELECT')
     or has_column_privilege('anon','public.store_eft_settings','branch_code','SELECT')
     or has_column_privilege('anon','public.store_eft_settings','account_type','SELECT')
     or has_column_privilege('anon','public.store_eft_settings','payment_instructions','SELECT') then
    raise exception 'anon can access EFT bank details';
  end if;
  select array_agg(column_name order by ordinal_position)
    into exposed_columns
    from information_schema.columns
   where table_schema='public' and table_name='storefront_eft_settings';
  if exposed_columns is distinct from array['store_id','enabled']::text[] then
    raise exception 'public EFT view has unexpected columns: %', exposed_columns;
  end if;
end $$;
