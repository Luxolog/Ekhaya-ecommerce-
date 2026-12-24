# M3 — Render staging PayFast test runbook

**Status:** implementation/source and DB acceptance are present; provider/browser acceptance is still pending.
**Scope:** Ekhaya Digital multi-merchant staging. Inganathi is one test merchant, not a platform special case.
**Environment:** Render staging only — https://ekhaya-digital-staging.onrender.com
**Never:** use production credentials, change live DNS, or promote/deploy production as part of this test.

## Sandbox setup

PayFast's public sandbox test account details (test-only; not a merchant's live account):
- Merchant ID: `10004002`
- Merchant Key: `q1cd2rdny4a53`
- Passphrase: `payfast`
- Process endpoint: `https://sandbox.payfast.co.za/eng/process`
- ITN validation endpoint: `https://sandbox.payfast.co.za/eng/query/validate`

Configure these only from the signed-in merchant's own **Store → Settings → Payments** page, select PayFast and **Sandbox**, and save. Each store must have its own provider configuration; never place these credentials in shared Render environment variables or copy one merchant's live keys to another tenant. If the UI or account rejects public sandbox values, record the exact error and stop rather than bypassing the credential vault/RLS.

## Test sequence and evidence

Run separately for two staging merchant accounts/stores (A and B). Use test products and staging-only customer data.

1. **Setup / isolation**
   - Save sandbox config for A; confirm B remains unconfigured until independently saved.
   - A can view/update its own gateway config; B cannot access A's settings, credentials, orders or customer data.
   - Confirm credentials are never returned in page/API responses or logs.
2. **Checkout start**
   - Place a valid order from A's published storefront and select PayFast.
   - Confirm order reference, exact server-calculated amount/currency and merchant-specific payment transaction.
   - Confirm form action uses the sandbox process endpoint, callback points to staging `/api/payments/payfast/itn`, and merchant/order fields are correct.
   - Unconfigured store, malformed order ID, wrong customer email on payment retry, already-paid order and amount below PayFast minimum are rejected.
3. **Provider round trip**
   - Complete a sandbox payment; verify PayFast returns to the staging checkout and sends an ITN.
   - Confirm app does not mark paid from browser return alone; only validated ITN changes payment state.
   - Verify server-side PayFast validation, signature, merchant ID and exact amount.
4. **Negative / idempotency**
   - Sandbox failed/cancelled payment remains unpaid and status is visible.
   - Wrong signature, unknown reference, merchant mismatch, amount mismatch and unsupported status are rejected.
   - Replay the same successful ITN: it must not create another order, charge, stock decrement or duplicate state transition.
   - Retry an unpaid order without duplicate order creation.
5. **Merchant operations**
   - A sees only A's order/customer record; B sees only B's.
   - Payment state remains distinct from fulfilment state; unpaid order cannot be dispatched/delivered.
   - Valid fulfilment update persists and unauthorized/cross-tenant update fails.
6. **Record results**
   - Capture staging order reference, payment transaction reference, environment, expected/actual state, UTC timestamp and sanitized response/log excerpt.
   - Never include credential values, full customer PII or production secrets in evidence.
   - Mark each gate PASS/FAIL/BLOCKED and link the evidence in the M3 acceptance register.

## Current evidence before this run

- Source reviewed: payment start uses encrypted per-store credentials and selects sandbox endpoint by saved environment; ITN checks signature, merchant, PayFast server validation and amount before calling confirmation/failure RPC.
- Rollback-contained staging DB tests previously exercised wrong amount rejection, valid confirmation, duplicate confirmation idempotency and paid-state transition. Fixture transaction was rolled back.
- Checkout acceptance SQL ran against staging without SQL error; its assertion notices were not independently surfaced by the connector.
- No merchant has PayFast credentials saved in staging; no actual PayFast sandbox payment/ITN or browser two-merchant E2E has yet been recorded.
- Render staging currently serves main commit `8a605d0c310a2022bce06463cae3521852135cb1`. This runbook is documentation only until merged; no deploy is triggered by this branch commit.
