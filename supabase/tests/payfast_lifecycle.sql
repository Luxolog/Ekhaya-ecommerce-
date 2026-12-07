-- Isolated PayFast lifecycle regression tests. Run only against the disposable local CI database.
begin;

do $$
declare
  v_owner uuid := 'f0000000-0000-4000-8000-000000000001';
  v_store uuid := 'f0000000-0000-4000-8000-000000000002';
  v_product_success uuid := 'f0000000-0000-4000-8000-000000000003';
  v_product_fail uuid := 'f0000000-0000-4000-8000-000000000004';
  v_product_expire uuid := 'f0000000-0000-4000-8000-000000000005';
  v_order_success uuid := 'f0000000-0000-4000-8000-000000000011';
  v_order_fail uuid := 'f0000000-0000-4000-8000-000000000012';
  v_order_expire uuid := 'f0000000-0000-4000-8000-000000000013';
  v_tx_success uuid := 'f0000000-0000-4000-8000-000000000021';
  v_tx_fail uuid := 'f0000000-0000-4000-8000-000000000022';
  v_tx_expire uuid := 'f0000000-0000-4000-8000-000000000023';
  v_result boolean;
  v_count integer;
  v_qty integer;
begin
  -- Fixture owner/store. The transaction is rolled back at the end of this file.
  insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values (v_owner, 'authenticated', 'authenticated', 'payfast-ci-owner@example.invalid', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now());
  insert into public.stores (id, owner_user_id, name, slug, currency, status)
  values (v_store, v_owner, 'PayFast CI Store', 'payfast-ci-store', 'ZAR', 'published');

  -- Disable only the subscription-plan gate while inserting disposable test products.
  alter table public.products disable trigger enforce_product_plan_limits;
  insert into public.products (id, store_id, name, slug, status, price, track_inventory, inventory_quantity, allow_backorder)
  values
    (v_product_success, v_store, 'Success fixture', 'success-fixture', 'published', 50, true, 8, false),
    (v_product_fail, v_store, 'Failure fixture', 'failure-fixture', 'published', 50, true, 8, false),
    (v_product_expire, v_store, 'Expiry fixture', 'expiry-fixture', 'published', 50, true, 8, false);
  alter table public.products enable trigger enforce_product_plan_limits;

  insert into public.orders (id, store_id, status, payment_status, currency, subtotal, grand_total, customer_email)
  values
    (v_order_success, v_store, 'pending', 'unpaid', 'ZAR', 100, 100, 'customer-success@example.invalid'),
    (v_order_fail, v_store, 'pending', 'unpaid', 'ZAR', 100, 100, 'customer-fail@example.invalid'),
    (v_order_expire, v_store, 'pending', 'unpaid', 'ZAR', 100, 100, 'customer-expire@example.invalid');

  -- Inventory has already been deducted by the checkout transaction before the reservation trigger records it.
  insert into public.order_items (order_id, product_id, product_name, quantity, unit_price, line_total)
  values
    (v_order_success, v_product_success, 'Success fixture', 2, 50, 100),
    (v_order_fail, v_product_fail, 'Failure fixture', 2, 50, 100),
    (v_order_expire, v_product_expire, 'Expiry fixture', 2, 50, 100);

  if (select count(*) from public.order_stock_reservations where order_id in (v_order_success, v_order_fail, v_order_expire) and status = 'reserved') <> 3 then
    raise exception 'Expected one stock reservation for each test order.';
  end if;

  insert into public.payment_transactions (id, store_id, order_id, provider, amount, currency, status, provider_payload)
  values
    (v_tx_success, v_store, v_order_success, 'payfast', 100, 'ZAR', 'pending', '{"merchant_payment_id":"ci-success"}'::jsonb),
    (v_tx_fail, v_store, v_order_fail, 'payfast', 100, 'ZAR', 'pending', '{"merchant_payment_id":"ci-fail"}'::jsonb),
    (v_tx_expire, v_store, v_order_expire, 'payfast', 100, 'ZAR', 'pending', '{"merchant_payment_id":"ci-expire"}'::jsonb);

  -- Wrong amount must not change payment or order state.
  v_result := public.confirm_payfast_payment(v_tx_success, 'ci-provider-success', 99, '{"test":true}'::jsonb);
  if v_result is distinct from false then raise exception 'Mismatched payment amount was accepted.'; end if;
  if (select status from public.payment_transactions where id = v_tx_success) <> 'pending' then
    raise exception 'Mismatched amount changed the payment transaction.';
  end if;

  -- Successful confirmation is idempotent and commits, but does not re-deduct, inventory.
  v_result := public.confirm_payfast_payment(v_tx_success, 'ci-provider-success', 100, '{"test":true}'::jsonb);
  if v_result is distinct from true then raise exception 'Valid payment confirmation failed.'; end if;
  v_result := public.confirm_payfast_payment(v_tx_success, 'ci-provider-success', 100, '{"duplicate":true}'::jsonb);
  if v_result is distinct from true then raise exception 'Duplicate successful ITN was not idempotent.'; end if;
  if (select payment_status from public.orders where id = v_order_success) <> 'paid' then
    raise exception 'Successful payment did not mark the order paid.';
  end if;
  if (select status from public.order_stock_reservations where order_id = v_order_success) <> 'committed' then
    raise exception 'Successful payment did not commit its stock reservation.';
  end if;
  if (select inventory_quantity from public.products where id = v_product_success) <> 8 then
    raise exception 'Successful payment unexpectedly changed inventory quantity.';
  end if;
  if (select count(*) from public.order_fulfillment_events where order_id = v_order_success and event_type = 'payment_confirmed') <> 1 then
    raise exception 'Successful payment did not enqueue exactly one fulfilment event.';
  end if;

  -- Dispatching a paid event queues customer and merchant notifications exactly once.
  v_count := public.dispatch_paid_order_fulfillment_events(50);
  if v_count <> 1 then raise exception 'Expected one paid fulfilment event to dispatch; got %.', v_count; end if;
  v_count := public.dispatch_paid_order_fulfillment_events(50);
  if v_count <> 0 then raise exception 'Repeated fulfilment dispatch processed an already completed event.'; end if;
  if (select count(*) from public.notification_queue where dedupe_key in ('order:'||v_order_success::text||':paid:customer','order:'||v_order_success::text||':paid:merchant')) <> 2 then
    raise exception 'Paid fulfilment dispatch did not create exactly two deduplicated notifications.';
  end if;

  -- Failure releases inventory once; repeated failure cannot release it again.
  v_result := public.fail_payfast_payment(v_tx_fail, '{"payment_status":"FAILED"}'::jsonb);
  if v_result is distinct from true then raise exception 'Failed payment transition did not succeed.'; end if;
  v_result := public.fail_payfast_payment(v_tx_fail, '{"duplicate":true}'::jsonb);
  if v_result is distinct from true then raise exception 'Duplicate failure notification was not idempotent.'; end if;
  if (select inventory_quantity from public.products where id = v_product_fail) <> 10 then
    raise exception 'Failed payment did not restore inventory exactly once.';
  end if;
  if (select status from public.order_stock_reservations where order_id = v_order_fail) <> 'released' then
    raise exception 'Failed payment did not mark its reservation released.';
  end if;
  v_result := public.confirm_payfast_payment(v_tx_fail, 'late-provider-fail', 100, '{}'::jsonb);
  if v_result is distinct from false then raise exception 'Late success revived a failed payment.'; end if;

  -- Expiry fails a stale pending transaction, releases its reservation and rejects a late success.
  update public.payment_transactions set created_at = now() - interval '2 hours' where id = v_tx_expire;
  update public.order_stock_reservations set expires_at = now() - interval '2 hours' where order_id = v_order_expire;
  v_count := public.expire_stale_payfast_reservations(now());
  if v_count <> 1 then raise exception 'Expected expiry to release one reservation; got %.', v_count; end if;
  if (select status from public.payment_transactions where id = v_tx_expire) <> 'failed' then
    raise exception 'Expiry did not fail the stale payment transaction.';
  end if;
  if (select payment_status from public.orders where id = v_order_expire) <> 'failed' then
    raise exception 'Expiry did not fail the unpaid order.';
  end if;
  if (select inventory_quantity from public.products where id = v_product_expire) <> 10 then
    raise exception 'Expiry did not restore inventory exactly once.';
  end if;
  v_result := public.confirm_payfast_payment(v_tx_expire, 'late-provider-expire', 100, '{}'::jsonb);
  if v_result is distinct from false then raise exception 'Late success revived an expired payment.'; end if;

  raise notice 'PayFast lifecycle regression tests passed.';
end;
$$;

rollback;