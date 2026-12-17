-- Keep merchant EFT account details private; public storefronts expose availability only.
revoke all on public.store_eft_settings from anon, public;
grant select, insert, update on public.store_eft_settings to authenticated;

drop view if exists public.storefront_eft_settings;
create view public.storefront_eft_settings as
select e.store_id, e.enabled
from public.store_eft_settings e
join public.stores s on s.id = e.store_id
where e.enabled = true and s.status = 'published';

revoke all on public.storefront_eft_settings from public;
grant select on public.storefront_eft_settings to anon, authenticated;

-- Anonymous callers must not be able to read any merchant bank-detail column.
do $$
begin
  if has_column_privilege('anon','public.store_eft_settings','bank_name','SELECT')
     or has_column_privilege('anon','public.store_eft_settings','account_name','SELECT')
     or has_column_privilege('anon','public.store_eft_settings','account_number','SELECT')
     or has_column_privilege('anon','public.store_eft_settings','branch_code','SELECT')
     or has_column_privilege('anon','public.store_eft_settings','account_type','SELECT')
     or has_column_privilege('anon','public.store_eft_settings','payment_instructions','SELECT') then
    raise exception 'Anonymous EFT bank-detail column access remains granted';
  end if;
end
$$;
