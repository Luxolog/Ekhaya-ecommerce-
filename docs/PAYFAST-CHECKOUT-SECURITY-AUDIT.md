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
