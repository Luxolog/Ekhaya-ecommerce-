# PayFast Checkout Security Audit

**Audit date:** 6 December 2026  
**Repository:** Luxolog/Ekhaya-ecommerce-  
**Branch:** feature/payfast-checkout-security-validated  
**Audited PR head:** ecbedd81cdfc10e11e81baac94d5f6f0c2f726bf

## Scope and safety boundaries

This is a source-code and CI-evidence audit of the guest storefront checkout and PayFast integration. No Vercel deployment, hosted Supabase write, production migration, live payment, credential inspection, or change to Ekhaya Price Checker / Ekhaya Business Leads was performed.

## Evidence verified

### Order and checkout capability

- The public order endpoint bounds the number of cart items and validates customer, address and item fields before calling the database.
- It creates a 32-byte random checkout capability and stores only its SHA-256 hash.
- The order, inventory decrements, initial notification queue rows and checkout-token insert are part of one database transaction through the RPC chain.
- The browser receives the raw token only in a `Cache-Control: no-store, private` response.
- Checkout capability lifetime is 30 minutes.
- The checkout token table has RLS enabled and direct access revoked from public, anon and authenticated roles. The server uses the service role.
- Stock is checked while product rows are locked, and decremented in the same transaction as order creation.

### Payment credentials

- The payment credentials table has RLS enabled and direct grants revoked from public, anon and authenticated roles.
- Read, save and test-status RPCs check store-manager permissions.
- The server-side vault uses AES-256-GCM with a 12-byte random IV and a server-only 32-byte encryption key.
- The dashboard can store sandbox or live credentials. This audit did not inspect or modify any merchant credential values.

### PayFast initiation and ITN

- PayFast start requires an unexpired checkout capability matching the order.
- A partial unique index allows only one pending PayFast transaction per order.
- The checkout signature implementation uses the custom checkout integration's documented ordering, uppercase URL escapes, `+` for spaces and appended passphrase.
- ITN processing checks merchant identity, signature, PayFast server validation, payment amount and supported payment status.
- The source-IP ranges in the ITN handler match the CIDRs listed in PayFast's developer documentation.
- The direct-Vercel ingress path reads `x-real-ip`. Vercel documents this header as identical to `x-forwarded-for` and says it overwrites `x-forwarded-for` to prevent client spoofing. This conclusion assumes requests reach Vercel directly; any upstream proxy must be separately reviewed.
- Payment confirmation and failure use restricted service-role RPCs. Confirmation locks payment and order rows; failure cannot overwrite an already-succeeded transaction.
- The public status endpoint uses an opaque payment reference and rejects references older than 24 hours or implausibly future-dated.

### Notifications

- Order creation queues customer and merchant order-received emails with unique deduplication keys.
- The notification dispatcher requires a constant-time-compared cron bearer secret and atomically claims queued rows before attempting delivery.
- This is evidence of order-received email queuing, not evidence of a separate paid-order fulfilment workflow.

## Findings and required follow-up

| ID | Severity / type | Finding | Required action |
|---|---|---|---|
| PF-01 | High — lifecycle reliability | A PayFast transaction is inserted as pending before the browser receives the generated payment form. If the response is lost after insert, the pending-attempt unique index can block retry indefinitely. | Implement same-attempt recovery or a transaction lease/reconciliation flow that cannot create overlapping live payment attempts. Test the ambiguous-response case. |
| PF-02 | High — acceptance evidence | No dedicated automated ITN/security tests were found in the repository tree. | Add tests for signature canonicalisation, invalid signature, amount mismatch, token expiry, duplicate ITN, contradictory/out-of-order ITN, and recovery. |
| PF-03 | Medium — input hardening | The ITN handler reads an unbounded request body and does not reject duplicate form keys. | Add bounded form-body parsing, content-type/field-count validation and duplicate-key rejection; cover it with tests. |
| PF-04 | Medium — environment acceptance | Sandbox mode intentionally bypasses source-IP allowlisting. | Verify this behaviour with PayFast sandbox callbacks; keep production allowlisting enabled. |
| PF-05 | Medium — fulfilment evidence | Initial order-received emails are enqueued at order creation, while a separate paid-order fulfilment or notification workflow was not evidenced. | Define and test the merchant's paid-order fulfilment expectations and ensure they are idempotent. |
| PF-06 | Medium — abuse controls | No server-side rate limit was evidenced on guest order creation. | Assess abuse exposure and implement a no-new-paid-infrastructure rate limit if required. |
| PF-07 | Medium — data lifecycle | Checkout capability expiry is enforced at payment start, but no cleanup policy for expired capability rows was evidenced. | Define retention and cleanup policy; do not expose raw tokens or hashes to clients. |

Severity denotes audit priority, not proof of exploitation. No test was performed against a live endpoint.

## CI evidence

Current audited head: `ecbedd81cdfc10e11e81baac94d5f6f0c2f726bf`

GitHub Actions run: [47620474144](https://github.com/Luxolog/Ekhaya-ecommerce-/actions/runs/47620474144)

- Local Supabase stack start: passed.
- Clean local migration reset: passed.
- Local Supabase stack stop: passed.
- TypeScript validation: passed.
- Next.js production build: passed.
- Both workflow jobs completed successfully.

These checks do not prove PayFast sandbox acceptance or runtime behaviour of hosted proxy headers.

## Milestone assessment

- Milestone 1: IN PROGRESS — broad source audit and clean CI evidence completed; PF-01 through PF-04 remain.
- Milestone 2: IN PROGRESS — atomic order/token and inventory behaviour verified by inspection and migration validation; ambiguous initiation recovery remains.
- Milestone 3: IN PROGRESS — core code paths verified; sandbox ITN evidence and contradictory-event acceptance remain.
- Milestone 4: BLOCKED — requires explicit approval for an isolated publicly reachable test environment and sandbox credentials entered through secure dashboard configuration.
- Milestone 5: IN PROGRESS — audit documentation added; sandbox evidence and final release review remain.

## Release recommendation

**Not ready for production approval.** The current branch has successful static/build and local-migration CI, but sandbox payment scenarios and several lifecycle/security tests remain outstanding.

PR #16 must remain open and unmerged. No deployment or production database operation is authorised by this audit.


## Merchant acceptance decisions (approved 6 December 2026)

These decisions are the authoritative business rules for implementation and acceptance testing.

### 1. Interrupted payment retry — reuse the same attempt

- If a customer retries after an interrupted or ambiguous PayFast initiation, recover and reuse the existing pending transaction and its original PayFast payment reference.
- Do not create a second pending attempt for the same order, and do not generate a different provider reference merely because the browser did not receive the first response.
- Before regenerating a payment form, verify that the recovered transaction belongs to the same order and matches the current order amount, currency and configured PayFast environment. If any value differs, fail closed and require a safe reconciliation path; do not silently reuse or create another attempt.
- Recovery must be safe under concurrent requests and idempotent.
- Acceptance tests must cover a lost initiation response, repeated start requests, concurrent retries, and mismatched amount/currency/environment.

### 2. Fulfilment — only after verified successful payment

- An order must not enter a paid/fulfilment-ready state based only on the browser return URL, a customer screenshot, or an unverified client-side status.
- Only a valid server-verified PayFast ITN, including signature, merchant, amount and provider validation checks, may transition the order/payment to paid.
- The paid transition and any paid-order fulfilment event/notification must be idempotent. Duplicate ITNs must not create duplicate fulfilment work.
- Failed, cancelled, pending or otherwise unverified payments must not trigger fulfilment.
- Add or verify a distinct paid-order merchant/customer notification or fulfilment event; the existing order-received notification at order creation is not a substitute.

### 3. Inventory — reserve at order creation

- Reserve the required quantity atomically when the order is created, so concurrent orders cannot oversell available stock.
- A successful payment converts the reservation into a completed sale without deducting the same stock a second time.
- A terminal failed/cancelled payment or an expired unpaid order must release its reservation exactly once, using an atomic/idempotent operation.
- A merely pending payment must retain its reservation while the order remains within its configured payment window.
- Reservation expiry/release must be tied to an explicit order/payment expiry policy and must not release stock for a payment that has already been verified as successful.
- Acceptance tests must cover concurrent stock contention, insufficient stock, successful payment, terminal failure, expiry, duplicate/out-of-order ITNs, and release-vs-payment race conditions.

## Implementation tracking after merchant decisions

- Same-attempt retry recovery has been added to the PayFast start route in follow-up code; it remains subject to the order amount/currency/environment comparison and sandbox acceptance criteria above.
- ITN form parsing has been hardened with request-size, content-type, field-count, field-length and duplicate-key checks in follow-up code; CI results for the latest head must be confirmed.
- Inventory is currently decremented in the order-creation transaction. The approved merchant rule is reservation semantics; verify the existing stock model and implement a once-only release/settlement lifecycle before claiming the full reservation workflow is complete.
- No deployment, PR merge, production migration, hosted production database write, or live payment is authorised by these decisions.


## Follow-up implementation — 6 December 2026

The following changes were added after the merchant acceptance decisions:

- PayFast start now selects the persisted order ID, amount, currency and provider payload for an existing pending attempt. Before returning a recovered payment form it compares the persisted order ID, amount (to the cent), currency and saved environment with the current order and merchant configuration. Any mismatch, including a legacy attempt without the environment marker, fails closed with HTTP 409.
- Definitively failed/cancelled payments release reserved inventory. The PayFast start route no longer permits a new attempt against an order whose payment status is already failed; the customer must place a new order so stock is checked and reserved again.
- Migration `20261206120000_payfast_reservations_and_fulfillment_events.sql` adds a private reservation ledger. Order-item insertion records tracked, non-backorder stock reservations in the same transaction as order creation and its existing inventory decrement. Verified payment commits those reservation records without another decrement. A terminal failed ITN releases each still-reserved quantity once, under transaction/order/reservation row locks.
- The same migration adds a private, deduplicated `payment_confirmed` fulfilment outbox event created atomically when an order transitions to paid. A consumer/dispatcher for that event is not yet implemented.
- Reservation rows carry a 30-minute expiry timestamp, but automatic expiry/release scheduling and the stale-pending-payment reconciliation path are still outstanding. Do not treat the expiry timestamp alone as proof that expired reservations are released.

### Validation status for this follow-up

- Commit `9b9349fc620c6d9a5fff8279e7340378594d8746` adds recovered-attempt consistency checks.
- Commit `2821db386ff8fe0b6f473f1c343881c152797d87` adds reservation and fulfilment-event database logic.
- Commit `9e2324749dc34ec2bb69835c83c620d19f259c2c` prevents payment initiation after terminal failure.
- GitHub Actions run `47624465638` is pending at the time of this update. No passing CI result is claimed for these changes.
- No sandbox credentials were copied into source, repository history, PR comments or logs. No PayFast sandbox payment or ITN callback has been executed.
- No deployment, PR merge, hosted database change, production migration or live payment has been performed.

### Remaining acceptance work

1. Run clean local Supabase migration reset and inspect the reservation/fulfilment schema and RPC behaviour.
2. Add automated tests for reservation creation, contention, commit, release idempotency and payment/release races.
3. Implement and test reservation expiry/reconciliation for abandoned orders and stale pending payment attempts.
4. Implement an idempotent consumer for `order_fulfillment_events`.
5. Run PayFast sandbox initiation, success, failure, cancellation, duplicate and out-of-order ITN acceptance in an explicitly approved isolated publicly reachable environment.
6. Recheck the latest CI run and perform a complete PR review before any release discussion.


## Validation and follow-up review — 6 December 2026

### Verified CI

GitHub Actions run [47626095106](https://github.com/LuxoloG/Ekhaya-ecommerce-/actions/runs/47626095106) completed successfully:

- Isolated Supabase stack startup: passed.
- Clean `supabase db reset` applying all repository migrations: passed.
- Application dependency installation: passed.
- Type check: passed.
- Production build: passed.

This validates migration application and application compilation/build at the commit associated with that run. It does not constitute PayFast sandbox acceptance or behavioural/concurrency test coverage.

### Follow-up fixes

- Commit `5c071c813fc088bde978a2041eb4c8ad3f258705` adds customer and merchant email rendering for `order_paid_customer` and `order_paid_merchant` in the existing notification dispatcher. Without these templates, the existing worker would reject the newly queued paid-order notification types.
- Commit `f4e23d2170c3111e02f3761adadd8e24424af4d2` makes the no-payment-attempt expiry path claim the reservation state transition before restoring stock, and aligns lock ordering with the order-first payment lifecycle to prevent duplicate restoration and reduce deadlock risk.
- Commit `4288ec639981b2c47cd7cc61ad38e56b4d602651` adds a CRON_SECRET-protected endpoint to invoke stale-reservation reconciliation and paid-order fulfilment-event dispatch.

### Remaining validation and operational gates

- The latest follow-up commits require a fresh CI run; no passing result is claimed for them yet.
- The new reconciliation endpoint exists but has not been scheduled or invoked. A scheduler must call it periodically with the configured CRON_SECRET. Do not create or enable a hosted schedule until the separately approved test/deployment environment exists.
- The repository currently has no dedicated automated payment lifecycle test suite or test script. Add focused automated coverage for the required retry, ITN, inventory, expiry, concurrency and notification behaviours before release.
- The notification dispatcher uses each merchant store's verified SMTP configuration, consistent with the existing notification worker. Confirm actual delivery using test SMTP settings in an isolated environment.
- PayFast sandbox payment and ITN acceptance remain outstanding. Rotate the sandbox secrets exposed in screenshots before use and configure replacements only through the secure merchant credential UI.
- No preview or production deployment, PR merge, hosted database mutation, production migration or live payment was performed.

## Follow-up review — reconciliation hardening

After the initial reconciliation implementation, a source review identified two defensive-correctness issues and corrected them on the feature branch:

- The reconciliation endpoint now parses the standard `Bearer <secret>` authorization header correctly. The previous regular expression could fail to strip the bearer prefix.
- The endpoint no longer returns raw database error messages to the caller. It logs only which reconciliation operation failed and returns a generic server error.
- The no-payment-attempt expiry loop now resets its `UPDATE ... RETURNING` claim variable before each reservation. This prevents a previous successful iteration's UUID from being mistaken for a new successful claim when a later update returns no row.

These are source-level corrections. The clean local migration reset, TypeScript check and production build must pass again on the resulting latest commit. No dedicated payment lifecycle/concurrency test suite has been added yet, and no reconciliation schedule or sandbox callback has been configured.
