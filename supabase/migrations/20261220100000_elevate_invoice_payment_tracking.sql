create table if not exists public.elevate_invoice_payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.elevate_invoices(id) on delete restrict,
  store_id uuid not null references public.stores(id) on delete restrict,
  owner_user_id uuid not null references auth.users(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  payment_date date not null default current_date,
  reference text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists elevate_invoice_payments_owner_date_idx on public.elevate_invoice_payments(owner_user_id,payment_date desc);
alter table public.elevate_invoice_payments enable row level security;
drop policy if exists "Store owners can read their invoice payments" on public.elevate_invoice_payments;
create policy "Store owners can read their invoice payments" on public.elevate_invoice_payments for select to authenticated
using (owner_user_id = auth.uid() and exists (select 1 from public.stores s where s.id=store_id and s.owner_user_id=auth.uid()));
grant select on public.elevate_invoice_payments to authenticated;

create or replace function public.register_elevate_invoice_payment(
  target_invoice_id uuid, requesting_owner_id uuid, payment_amount numeric, payment_date_value date, payment_reference text
) returns table(payment_id uuid, amount_paid numeric, balance numeric, invoice_status text)
language plpgsql security definer set search_path = ''
as $$
declare i public.elevate_invoices%rowtype; new_payment public.elevate_invoice_payments%rowtype; total_paid numeric;
begin
  select * into i from public.elevate_invoices where id=target_invoice_id and owner_user_id=requesting_owner_id for update;
  if not found then raise exception 'Invoice not found or access denied'; end if;
  if i.status='cancelled' then raise exception 'Cancelled invoices cannot receive payments'; end if;
  if payment_amount is null or payment_amount <= 0 then raise exception 'Payment amount must be greater than zero'; end if;
  select coalesce(sum(amount),0) into total_paid from public.elevate_invoice_payments where invoice_id=i.id;
  if total_paid + payment_amount > i.total_amount then raise exception 'Payment exceeds the remaining invoice balance'; end if;
  insert into public.elevate_invoice_payments(invoice_id,store_id,owner_user_id,amount,payment_date,reference)
  values(i.id,i.store_id,i.owner_user_id,payment_amount,coalesce(payment_date_value,current_date),coalesce(payment_reference,'')) returning * into new_payment;
  total_paid := total_paid + payment_amount;
  update public.elevate_invoices set status=case when total_paid >= total_amount then 'paid' else 'partially_paid' end, updated_at=now()
  where id=i.id;
  return query select new_payment.id,total_paid,i.total_amount-total_paid,
    case when total_paid >= i.total_amount then 'paid' else 'partially_paid' end::text;
end;
$$;
revoke all on function public.register_elevate_invoice_payment(uuid,uuid,numeric,date,text) from public,anon,authenticated;
grant execute on function public.register_elevate_invoice_payment(uuid,uuid,numeric,date,text) to service_role;
