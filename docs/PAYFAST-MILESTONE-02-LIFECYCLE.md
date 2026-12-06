# PayFast Milestone 2 — Payment Lifecycle Hardening

**Date:** 6 December 2026  
**Branch:** `feature/payfast-checkout-security-validated`  
**Implementation baseline:** `153749206f14e46238237008a5fc9019a8198066` (database guard migration), followed by `3f21616452d24b9eb1479499e3b43d415ec5d49f` (bounded start request)

## Work completed

### Payment initiation input boundary

Updated `src/app/api/payments/payfast/start/route.ts` to:

- Require `application/json`.
- Read the request body as a stream with an 8 KiB maximum.
- Reject oversized bodies, malformed UTF-8, malformed JSON, arrays and non-object JSON.
- Validate the order ID and checkout capability after parsing.
- Return a generic public 500 error instead of exposing raw exception messages.

### Expiry versus payment-start race

Source review identified a race in the abandoned-checkout expiry path: expiry could observe no payment attempt, then race with a new payment-attempt insert. The new migration `20261206140000_payfast_order_state_guard.sql`:

- Adds a database trigger that locks the order before accepting a pending PayFast payment transaction.
- Rejects a new pending PayFast attempt if the order is no longer unpaid/pending.
- Replaces `confirm_payfast_payment` with an explicit order-state allowlist, preventing a pending transaction from reviving an order already failed by expiry.
- Rechecks for pending/succeeded PayFast attempts after the no-attempt expiry path acquires the order lock.

The intended serialization is:
- If payment initiation locks/inserts first, expiry waits and then sees the pending attempt.
- If expiry locks/fails first, the later payment-attempt trigger waits and rejects the failed order.
- A late confirmation cannot revive a failed order.

## State-transition rules retained

- Pending attempt can confirm only when the order remains unpaid/pending and amount checks pass.
- Succeeded attempts remain idempotent on repeated successful confirmation.
- Failed attempts cannot be confirmed.
- A failed/cancelled notification cannot overwrite a succeeded transaction.
- Browser return/cancel routes remain informational only; verified ITN plus server-side validation is the payment authority.
- Retry continues to recover the same pending attempt and provider reference, with order/amount/currency/environment consistency checks.

## Validation status

**IN PROGRESS — CI pending at time of writing.**

- GitHub Actions run [47680545139](https://github.com/Luxolog/Ekhaya-ecommerce-/actions/runs/47680545139) was pending for commit `3f21616452d24b9eb1479499e3b43d415ec5d49f`.
- The migration and application changes must pass the clean local Supabase migration workflow and application typecheck/build before this milestone can be marked PASS.
- No dedicated behavioural/concurrency test suite exists yet; that is Milestone 5.
- No sandbox payment, hosted DB write, deployment, cron activation or live payment was performed.

## Remaining lifecycle risks

- Runtime concurrency behaviour still needs deterministic database tests.
- The order/payment state model should be covered with explicit tests for expired unpaid orders, late ITNs, concurrent start requests and contradictory notifications.
- Sandbox callbacks and actual proxy source-IP behaviour remain unverified.

## Acceptance

Milestone 2 is **implemented but not yet accepted** pending CI and behavioural tests. Do not treat source inspection alone as proof of race-free execution.
