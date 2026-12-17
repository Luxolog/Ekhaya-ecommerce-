-- Invoice-backed platform-owner entitlement for exceptional flagship/owned merchants.
-- This is an explicit admin grant, not a subscription or client-side plan bypass.
alter table public.stores
  add column if not exists invoice_entitlement_status text not null default 'none'
    check (invoice_entitlement_status in ('none','pending','approved','revoked')),
  add column if not exists invoice_entitlement_reference text,
  add column if not exists invoice_entitlement_note text,
  add column if not exists invoice_entitlement_granted_by uuid references auth.users(id) on delete set null,
  add column if not exists invoice_entitlement_granted_at timestamptz;

create or replace function public.store_has_approved_invoice_entitlement(target_store_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.stores s
    where s.id = target_store_id
      and s.owner_user_id = (select auth.uid())
      and s.invoice_entitlement_status = 'approved'
  );
$$;
revoke all on function public.store_has_approved_invoice_entitlement(uuid) from public, anon;
grant execute on function public.store_has_approved_invoice_entitlement(uuid) to authenticated;

create or replace function public.set_store_invoice_entitlement(
  target_store_id uuid,
  entitlement_status text,
  invoice_reference text default null,
  admin_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_role text;
begin
  select p.platform_role into caller_role
  from public.profiles p
  where p.id = auth.uid();

  if caller_role is distinct from 'admin' then
    raise exception 'Platform administrator access required' using errcode = '42501';
  end if;

  if entitlement_status not in ('pending','approved','revoked','none') then
    raise exception 'Invalid invoice entitlement status' using errcode = '22023';
  end if;

  update public.stores
  set invoice_entitlement_status = entitlement_status,
      invoice_entitlement_reference = nullif(trim(invoice_reference),''),
      invoice_entitlement_note = nullif(trim(admin_note),''),
      invoice_entitlement_granted_by = case when entitlement_status = 'approved' then auth.uid() else null end,
      invoice_entitlement_granted_at = case when entitlement_status = 'approved' then now() else null end,
      updated_at = now()
  where id = target_store_id;

  if not found then
    raise exception 'Store not found' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function public.set_store_invoice_entitlement(uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.set_store_invoice_entitlement(uuid,text,text,text) to authenticated;

comment on column public.stores.invoice_entitlement_status is
  'Owner/admin controlled invoice-based platform entitlement; approval is explicit and does not create a recurring subscription.';
