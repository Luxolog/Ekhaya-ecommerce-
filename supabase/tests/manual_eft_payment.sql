-- Manual EFT confirmation idempotency and tenant authorization regression test.
-- Run only against the disposable local CI database.
begin;

do $$
declare
  v_owner uuid := 'e0000000-0000-4000-8000-000000000001';
  v_attacker uuid := 'e0000000-0000-4000-8000-000000000005';
  v_store uuid := 'e0000000-0000-4000-8000-000000000002';
  v_order uuid := 'e0000000-0000-4000-8000-000000000003';
  v_order_no_proof uuid := 'e0000000-0000-4000-8000-000000000004';
  v_count integer;
  v_status text;
begin
  insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values
    (v_owner, 'authenticated', 'authenticated', 'eft-ci-owner@example.invalid', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
    (v_attacker, 'authenticated', 'authenticated', 'eft-ci-unrelated@example.invalid', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now());

  insert into public.stores (id, owner_user_id, name, slug, currency, status, storefront_appearance, settings)
  values (
    v_store, v_owner, 'EFT CI Store', 'eft-ci-store', 'ZAR', 'published',
    '{"eft_enabled":true}'::jsonb,
    '{"payment":{"eft":{"bank_name":"Test Bank","account_name":"EFT CI","account_number":"1234567890","account_type":"Cheque"}}}'::jsonb
  );

  insert into public.orders (id, store_id, status, payment_status, currency, subtotal, grand_total, customer_email)
  values (v_order, v_store, 'pending', 'unpaid', 'ZAR', 125, 125, 'eft-customer@example.invalid');

  insert into public.orders (id, store_id, status, payment_status, currency, subtotal, grand_total, customer_email)
  values (v_order_no_proof, v_store, 'pending', 'unpaid', 'ZAR', 75, 75, 'eft-no-proof@example.invalid');

  insert into public.eft_payment_proofs (
    order_id, store_id, storage_path, original_filename, mime_type, file_size, status
  ) values (
    v_order, v_store, 'eft-ci/' || v_order::text || '/proof.pdf',
    'proof.pdf', 'application/pdf', 128, 'submitted'
  );

  -- An unrelated authenticated user must not be able to confirm this store's EFT.
  perform set_config('request.jwt.claim.sub', v_attacker::text, true);
  set local role authenticated;
  begin
    perform public.confirm_manual_eft_payment(v_order);
    raise exception 'An unrelated merchant was allowed to confirm this EFT payment.';
  exception when others then
    if sqlerrm not like '%not authorised%' then
      raise;
    end if;
  end;
  reset role;

  -- The store owner may confirm only after a proof has been submitted.
  perform set_config('request.jwt.claim.sub', v_owner::text, true);
  set local role authenticated;

  begin
    perform public.confirm_manual_eft_payment(v_order_no_proof);
    raise exception 'EFT confirmation without proof should have failed.';
  exception when others then
    if sqlerrm not like '%submitted proof%' then
      raise;
    end if;
  end;

  -- The legacy offline-payment RPC must not bypass the paid-plan EFT proof flow.
  begin
    perform public.confirm_store_offline_order_payment(v_order);
    raise exception 'Legacy offline confirmation bypassed the EFT proof workflow.';
  exception when others then
    if sqlerrm not like '%EFT proof workflow%' then
      raise;
    end if;
  end;

  select status into v_status from public.confirm_manual_eft_payment(v_order);
  if v_status <> 'paid' then
    raise exception 'First EFT confirmation did not return paid.';
  end if;

  select status into v_status from public.confirm_manual_eft_payment(v_order);
  if v_status <> 'paid' then
    raise exception 'Repeated EFT confirmation was not idempotent.';
  end if;

  reset role;

  select count(*) into v_count
  from public.payment_transactions
  where order_id = v_order and provider = 'manual' and status = 'succeeded'
    and provider_payload ->> 'method' = 'eft';
  if v_count <> 1 then
    raise exception 'Expected exactly one successful manual EFT transaction; got %.', v_count;
  end if;

  if (select payment_status from public.orders where id = v_order) <> 'paid' then
    raise exception 'EFT confirmation did not mark the order paid.';
  end if;

  raise notice 'Manual EFT confirmation authorization and idempotency regression tests passed.';
end;
$$;

rollback;
