-- M1 regression test: anonymous role must never read merchant EFT banking data.
do $$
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
  if not has_column_privilege('anon','public.storefront_eft_settings','store_id','SELECT')
     or not has_column_privilege('anon','public.storefront_eft_settings','enabled','SELECT') then
    raise exception 'public checkout lacks safe EFT enabled flag';
  end if;
  if has_column_privilege('anon','public.storefront_eft_settings','bank_name','SELECT')
     or has_column_privilege('anon','public.storefront_eft_settings','account_number','SELECT')
     or has_column_privilege('anon','public.storefront_eft_settings','payment_instructions','SELECT') then
    raise exception 'public EFT view exposes banking details';
  end if;
end $$;
