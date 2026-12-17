-- Return merchant EFT details only for a matching, unpaid EFT order.
-- This RPC is server-only; the application service role calls it after resolving
-- the public store slug and order UUID. No public storefront role can execute it.
create or replace function public.get_order_eft_payment_details(
  p_order_id uuid,
  p_store_id uuid
) returns table(
  bank_name text,
  account_name text,
  account_number text,
  branch_code text,
  account_type text,
  payment_instructions text
)
language sql
stable
security definer
set search_path = public
as $$
  select e.bank_name, e.account_name, e.account_number,
         e.branch_code, e.account_type, e.payment_instructions
  from public.orders o
  join public.store_eft_settings e on e.store_id = o.store_id
  join public.stores s on s.id = o.store_id
  where o.id = p_order_id
    and o.store_id = p_store_id
    and s.status = 'published'
    and o.payment_status = 'unpaid'
    and o.payment_method = 'eft'
    and e.enabled = true
    and length(trim(coalesce(e.bank_name,''))) >= 2
    and length(trim(coalesce(e.account_name,''))) >= 2
    and length(trim(coalesce(e.account_number,''))) >= 4;
$$;
revoke all on function public.get_order_eft_payment_details(uuid,uuid) from public, anon, authenticated;
grant execute on function public.get_order_eft_payment_details(uuid,uuid) to service_role;
