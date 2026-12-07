#!/usr/bin/env bash
set -Eeuo pipefail

DB_URL="${DATABASE_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}"
TMP_DIR="$(mktemp -d)"
cleanup() {
  local status=$?
  if [[ $status -ne 0 ]]; then
    echo "Concurrent PayFast test failed (exit $status). Captured session output follows:" >&2
    for log in "$TMP_DIR"/*.log; do
      [[ -f "$log" ]] || continue
      echo "--- $log ---" >&2
      cat "$log" >&2
    done
  fi
  psql "$DB_URL" -v ON_ERROR_STOP=1 >/dev/null <<'SQL' || echo "WARNING: fixture cleanup failed; disposable CI database will be discarded." >&2
delete from public.orders where id in (
  'f1000000-0000-4000-8000-000000000011',
  'f1000000-0000-4000-8000-000000000012'
);
delete from public.products where id in (
  'f1000000-0000-4000-8000-000000000003',
  'f1000000-0000-4000-8000-000000000004'
);
delete from public.stores where id='f1000000-0000-4000-8000-000000000002';
delete from auth.users where id='f1000000-0000-4000-8000-000000000001';
SQL
  rm -rf "$TMP_DIR"
  return "$status"
}
trap cleanup EXIT

psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/payfast_concurrency_setup.sql

# Two independent PostgreSQL sessions confirm the same transaction concurrently.
psql "$DB_URL" -v ON_ERROR_STOP=1 -c "select public.confirm_payfast_payment('f1000000-0000-4000-8000-000000000021','race-confirm-a',100,'{}'::jsonb)" >"$TMP_DIR/confirm-a.log" 2>&1 &
PID_A=$!
psql "$DB_URL" -v ON_ERROR_STOP=1 -c "select public.confirm_payfast_payment('f1000000-0000-4000-8000-000000000021','race-confirm-b',100,'{}'::jsonb)" >"$TMP_DIR/confirm-b.log" 2>&1 &
PID_B=$!
wait "$PID_A"
wait "$PID_B"

# Race a successful confirmation against a terminal failure on a second payment.
psql "$DB_URL" -v ON_ERROR_STOP=1 <<'SQL' >"$TMP_DIR/race-confirm.log" 2>&1 &
select public.confirm_payfast_payment(
  'f1000000-0000-4000-8000-000000000022',
  'race-confirm-vs-fail',
  100,
  '{}'::jsonb
);
SQL
PID_C=$!
psql "$DB_URL" -v ON_ERROR_STOP=1 <<'SQL' >"$TMP_DIR/race-fail.log" 2>&1 &
select public.fail_payfast_payment(
  'f1000000-0000-4000-8000-000000000022',
  '{"test":"concurrent failure"}'::jsonb
);
SQL
PID_D=$!
wait "$PID_C"
wait "$PID_D"

psql "$DB_URL" -v ON_ERROR_STOP=1 <<'SQL'
do $$
declare
  tx_status text;
  order_payment_status text;
  reservation_status text;
  stock integer;
  event_count integer;
begin
  select status into tx_status from public.payment_transactions
    where id='f1000000-0000-4000-8000-000000000021';
  select payment_status into order_payment_status from public.orders
    where id='f1000000-0000-4000-8000-000000000011';
  select status into reservation_status from public.order_stock_reservations
    where order_id='f1000000-0000-4000-8000-000000000011';
  select inventory_quantity into stock from public.products
    where id='f1000000-0000-4000-8000-000000000003';
  select count(*) into event_count from public.order_fulfillment_events
    where order_id='f1000000-0000-4000-8000-000000000011' and event_type='payment_confirmed';

  if tx_status <> 'succeeded' or order_payment_status <> 'paid'
     or reservation_status <> 'committed' or stock <> 8 or event_count <> 1 then
    raise exception 'Concurrent duplicate confirmation invariant failed: tx %, order %, reservation %, stock %, events %',
      tx_status, order_payment_status, reservation_status, stock, event_count;
  end if;

  select pt.status, o.payment_status, r.status, p.inventory_quantity
    into tx_status, order_payment_status, reservation_status, stock
  from public.payment_transactions pt
  join public.orders o on o.id=pt.order_id
  join public.order_stock_reservations r on r.order_id=o.id
  join public.products p on p.id=r.product_id
  where pt.id='f1000000-0000-4000-8000-000000000022';

  if tx_status='succeeded' then
    if order_payment_status <> 'paid' or reservation_status <> 'committed' or stock <> 8 then
      raise exception 'Confirmation won race but state is inconsistent.';
    end if;
  elsif tx_status='failed' then
    if order_payment_status <> 'failed' or reservation_status <> 'released' or stock <> 10 then
      raise exception 'Failure won race but state is inconsistent.';
    end if;
  else
    raise exception 'Unexpected terminal race transaction status: %', tx_status;
  end if;

  raise notice 'Concurrent PayFast confirmation/failure tests passed.';
end;
$$;
SQL

echo "Concurrent PayFast database tests passed."
