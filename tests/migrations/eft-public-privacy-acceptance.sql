-- Regression checks for public EFT bank-detail privacy.
do $$
begin
  if has_table_privilege('anon','public.store_eft_settings','SELECT')
     or has_column_privilege('anon','public.store_eft_settings','bank_name','SELECT')
     or has_column_privilege('anon','public.store_eft_settings','account_name','SELECT')
     or has_column_privilege('anon','public.store_eft_settings','account_number','SELECT')
     or has_column_privilege('anon','public.store_eft_settings','branch_code','SELECT')
     or has_column_privilege('anon','public.store_eft_settings','account_type','SELECT')
     or has_column_privilege('anon','public.store_eft_settings','payment_instructions','SELECT') then
    raise exception 'Anonymous users must not be able to select EFT banking details';
  end if;

  if not has_column_privilege('anon','public.storefront_eft_settings','store_id','SELECT')
     or not has_column_privilege('anon','public.storefront_eft_settings','enabled','SELECT') then
    raise exception 'Public checkout must retain the non-sensitive EFT enabled flag';
  end if;

  if has_column_privilege('anon','public.storefront_eft_settings','bank_name','SELECT')
     or has_column_privilege('anon','public.storefront_eft_settings','account_number','SELECT')
     or has_column_privilege('anon','public.storefront_eft_settings','payment_instructions','SELECT') then
    raise exception 'Public EFT view must not expose bank details';
  end if;
end $$;
