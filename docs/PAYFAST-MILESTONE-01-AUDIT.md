# PayFast 10-Milestone Execution — Milestone 1 Audit

**Date:** 6 December 2026  
**Repository:** `Luxolog/Ekhaya-ecommerce-`  
**Branch:** `feature/payfast-checkout-security-validated`  
**Audited commit:** `9fe1daf7de1415940db2f0387013fc53f19a547c`  
**Pull request:** [#16](https://github.com/Luxolog/Ekhaya-ecommerce-/pull/16)

## Scope and safety

Read-only source and CI audit of the existing PayFast checkout, payment routes, notification/reconciliation routes, checkout UI and latest payment-related migrations. No deployment, merge, hosted database write, production migration, live payment, credential access or unrelated project change was performed.

## Repository and CI state

- PR #16 is open, draft and unmerged.
- PR head matches the audited branch and commit above.
- GitHub Actions run [47674270090](https://github.com/Luxolog/Ekhaya-ecommerce-/actions/runs/47674270090), **Local Supabase Migration Validation**, completed successfully on the audited commit.
- The workflow validates clean local Supabase migration reset and application typecheck/build. It is not a payment behaviour or sandbox acceptance suite.
- `package.json` currently exposes `dev`, `build`, `start`, `lint` and `typecheck`; no dedicated test script or test runner is configured.

## Verified implementation

### Checkout and PayFast initiation

- Guest checkout creates an opaque 32-byte checkout capability and stores only its hash; the token is used to authorize payment initiation.
- PayFast start validates the checkout capability, order eligibility, merchant credentials and amount minimum.
- Existing pending attempts are recovered and reused, including the persisted provider reference.
- Recovered attempts are checked against order ID, amount, currency and saved merchant environment.
- A partial unique index protects against multiple pending PayFast attempts per order.
- PayFast start constructs the signed form for sandbox or production using the merchant's stored environment.

### ITN processing

- ITN body is bounded to 16 KiB, requires URL-encoded form content, rejects malformed UTF-8, limits fields and rejects duplicate keys.
- ITN validates the merchant payment reference, merchant identity, signature, PayFast server validation, gross amount and supported payment status.
- Payment confirmation and failure use restricted service-role RPCs.
- Production source-IP validation uses the request's `x-real-ip` header and configured PayFast CIDRs; sandbox bypasses the source-IP allowlist. This still requires confirmation against the actual ingress/proxy path before production reliance.
- Browser return status is informational and does not itself confirm payment.

### Inventory and fulfilment

- Order creation decrements tracked stock inside the order transaction.
- An after-insert trigger records that already-deducted quantity in `order_stock_reservations`; it is a ledger for the reservation rather than a second stock decrement.
- Successful confirmation commits reserved ledger rows without another decrement.
- Failed/cancelled payment releases reserved quantities once, under transaction/order/reservation locks.
- A 30-minute expiry/reconciliation RPC marks stale pending payment attempts failed before releasing stock.
- Paid transition creates a unique `payment_confirmed` outbox event.
- A dispatcher converts paid events into deduplicated customer and merchant notification queue rows.
- The protected reconciliation route calls expiry and paid-event dispatch. It has not been scheduled or invoked.

## Findings and remaining gaps

| ID | Priority | Finding | Required follow-up |
|---|---|---|---|
| M1-01 | High | No dedicated automated payment lifecycle/concurrency test suite or test script exists. | Milestone 5: add deterministic isolated route and database tests. |
| M1-02 | High | PayFast start route parses JSON without an explicit body-size/content-type boundary and returns caught exception messages to the client. | Harden request parsing and return generic public errors; keep detailed safe diagnostics server-side. |
| M1-03 | High | Sandbox and production ITN behaviour have not been exercised with actual PayFast callback samples. | Milestones 3 and 9: verify canonicalization and callbacks in an approved isolated environment. |
| M1-04 | High | Trusted source IP relies on `x-real-ip`; the direct-ingress assumption and any upstream proxy must be verified in the intended hosting path. | Confirm the actual trusted ingress before production enablement; do not accept caller-controlled forwarding headers. |
| M1-05 | Medium | The expiry endpoint is not scheduled or invoked. | Keep inactive under current authorization; prepare operational instructions and verify with isolated tests. |
| M1-06 | Medium | Notification worker claims queue rows as processing, but the inspected handler does not show a stale-processing lease/recovery path. A worker interruption after claim may strand a row. | Inspect queue schema and implement/test safe stale-claim recovery if no existing mechanism covers it. |
| M1-07 | Medium | The checkout UI stores the checkout capability in sessionStorage to support retry. | Review browser exposure, expiry, cleanup and XSS assumptions; do not log or expose the token elsewhere. |
| M1-08 | Medium | Existing PR description contains a prior five-milestone report and stale CI references. | Update progress documentation; avoid overwriting PR body unless separately necessary. |
| M1-09 | Medium | Notification dispatcher and reconciliation are separate protected routes; only the reconciliation route dispatches paid events, while notification delivery requires the notification worker to run independently. | Document the two-stage operational dependency and test both stages. |

## Milestone 1 assessment

**Status: PASS WITH FOLLOW-UP FINDINGS.**

The current branch, PR state, key payment routes, checkout UI, relevant SQL migrations and CI state have been inspected. Findings above are carried forward into the next milestones. This is a source audit, not proof of runtime or sandbox acceptance.

## Release boundary

PR #16 remains open, draft and unmerged. No deployment, production database operation, live payment, hosted cron activation or credential inspection was performed. Production readiness is not established.
