-- Private EFT proof-of-payment storage and submission records.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('eft-payment-proofs','eft-payment-proofs',false,5242880,array['application/pdf','image/jpeg','image/png'])
on conflict (id) do update set public=false,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;

create table if not exists public.eft_payment_proofs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  storage_path text not null unique,
  original_filename text not null,
  mime_type text not null check (mime_type in ('application/pdf','image/jpeg','image/png')),
  file_size integer not null check (file_size between 1 and 5242880),
  status text not null default 'submitted' check (status in ('submitted','rejected','approved')),
  rejection_reason text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.eft_proof_tokens (
 order_id uuid primary key references public.orders(id) on delete cascade,
 token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}
revoke all on public.eft_payment_proofs from public, anon, authenticated;
grant select,insert,update,delete on public.eft_payment_proofs to service_role;

-- A proof is mandatory before a merchant can confirm an EFT order as paid.
create or replace function private.confirm_manual_eft_payment_impl(p_order_id uuid)
returns table(order_id uuid, payment_status text, status text)
language plpgsql security definer
set search_path = public, private, pg_temp
as $$
declare v_order public.orders%rowtype; v_store public.stores%rowtype; v_proof public.eft_payment_proofs%rowtype;
begin
 if auth.uid() is null then raise exception 'Please sign in to confirm this payment.'; end if;
 select * into v_order from public.orders where id=p_order_id for update;
 if not found then raise exception 'Order not found.'; end if;
 select * into v_store from public.stores where id=v_order.store_id;
 if not found then raise exception 'Store not found.'; end if;
 if v_store.owner_user_id<>auth.uid() and not exists(select 1 from public.store_members m where m.store_id=v_order.store_id and m.user_id=auth.uid() and m.role in ('owner','admin','manager')) then
  raise exception 'You are not authorised to confirm this payment.';
 end if;
 if coalesce(v_store.storefront_appearance->>'eft_enabled','false')<>'true' or coalesce(v_store.settings #>> '{payment,eft,account_number}','')='' then raise exception 'EFT is not configured for this store.'; end if;
 if v_order.payment_status='paid' then
  if exists(select 1 from public.payment_transactions p where p.order_id=v_order.id and p.store_id=v_order.store_id and p.provider='manual' and p.status='succeeded' and p.provider_payload->>'method'='eft') then return query select v_order.id,'paid'::text,v_order.status; return; end if;
  raise exception 'This order has already been paid using another payment method.';
 end if;
 if v_order.payment_status<>'unpaid' or v_order.status not in ('pending','payment_pending') then raise exception 'This order is no longer awaiting an EFT payment.'; end if;
 select * into v_proof from public.eft_payment_proofs where order_id=v_order.id and store_id=v_order.store_id for update;
 if not found or v_proof.status<>'submitted' then raise exception 'A submitted proof of payment must be reviewed before confirming EFT.'; end if;
 update public.eft_payment_proofs set status='approved',reviewed_at=now(),reviewed_by=auth.uid(),updated_at=now() where id=v_proof.id;
 insert into public.payment_transactions(store_id,order_id,provider,amount,currency,status,provider_payload)
 values(v_order.store_id,v_order.id,'manual',v_order.grand_total,v_order.currency,'succeeded',jsonb_build_object('method','eft','confirmed_by',auth.uid(),'confirmed_at',now(),'proof_id',v_proof.id));
 update public.order_stock_reservations set status='committed',settled_at=now() where order_id=v_order.id and status='reserved';
 update public.orders set payment_status='paid',status='paid',updated_at=now() where id=v_order.id;
 return query select v_order.id,'paid'::text,'paid'::text;
end; $$;
revoke all on function private.confirm_manual_eft_payment_impl(uuid) from public,anon;
grant execute on function private.confirm_manual_eft_payment_impl(uuid) to authenticated;
),
 expires_at timestamptz not null,
 created_at timestamptz not null default now()
);
alter table public.eft_proof_tokens enable row level security;
revoke all on public.eft_proof_tokens from public, anon, authenticated;
grant select, insert, delete on public.eft_proof_tokens to service_role;

alter table public.eft_payment_proofs enable row level security;
revoke all on public.eft_payment_proofs from public, anon, authenticated;
grant select,insert,update,delete on public.eft_payment_proofs to service_role;

-- A proof is mandatory before a merchant can confirm an EFT order as paid.
create or replace function private.confirm_manual_eft_payment_impl(p_order_id uuid)
returns table(order_id uuid, payment_status text, status text)
language plpgsql security definer
set search_path = public, private, pg_temp
as $$
declare v_order public.orders%rowtype; v_store public.stores%rowtype; v_proof public.eft_payment_proofs%rowtype;
begin
 if auth.uid() is null then raise exception 'Please sign in to confirm this payment.'; end if;
 select * into v_order from public.orders where id=p_order_id for update;
 if not found then raise exception 'Order not found.'; end if;
 select * into v_store from public.stores where id=v_order.store_id;
 if not found then raise exception 'Store not found.'; end if;
 if v_store.owner_user_id<>auth.uid() and not exists(select 1 from public.store_members m where m.store_id=v_order.store_id and m.user_id=auth.uid() and m.role in ('owner','admin','manager')) then
  raise exception 'You are not authorised to confirm this payment.';
 end if;
 if coalesce(v_store.storefront_appearance->>'eft_enabled','false')<>'true' or coalesce(v_store.settings #>> '{payment,eft,account_number}','')='' then raise exception 'EFT is not configured for this store.'; end if;
 if v_order.payment_status='paid' then
  if exists(select 1 from public.payment_transactions p where p.order_id=v_order.id and p.store_id=v_order.store_id and p.provider='manual' and p.status='succeeded' and p.provider_payload->>'method'='eft') then return query select v_order.id,'paid'::text,v_order.status; return; end if;
  raise exception 'This order has already been paid using another payment method.';
 end if;
 if v_order.payment_status<>'unpaid' or v_order.status not in ('pending','payment_pending') then raise exception 'This order is no longer awaiting an EFT payment.'; end if;
 select * into v_proof from public.eft_payment_proofs where order_id=v_order.id and store_id=v_order.store_id for update;
 if not found or v_proof.status<>'submitted' then raise exception 'A submitted proof of payment must be reviewed before confirming EFT.'; end if;
 update public.eft_payment_proofs set status='approved',reviewed_at=now(),reviewed_by=auth.uid(),updated_at=now() where id=v_proof.id;
 insert into public.payment_transactions(store_id,order_id,provider,amount,currency,status,provider_payload)
 values(v_order.store_id,v_order.id,'manual',v_order.grand_total,v_order.currency,'succeeded',jsonb_build_object('method','eft','confirmed_by',auth.uid(),'confirmed_at',now(),'proof_id',v_proof.id));
 update public.order_stock_reservations set status='committed',settled_at=now() where order_id=v_order.id and status='reserved';
 update public.orders set payment_status='paid',status='paid',updated_at=now() where id=v_order.id;
 return query select v_order.id,'paid'::text,'paid'::text;
end; $$;
revoke all on function private.confirm_manual_eft_payment_impl(uuid) from public,anon;
grant execute on function private.confirm_manual_eft_payment_impl(uuid) to authenticated;
