# Booking M8 — validation hardening and readiness audit

Branch: `security/booking-travel-privacy-20261217`

## Implemented in this batch
- Added `20261217160000_booking_rpc_merchant_travel_buffer.sql`, replacing the trusted booking creation function with a validated merchant travel buffer argument.
- The trusted RPC checks the buffer range (0–120 minutes), persists it per booking, and uses it in appointment/travel conflict validation.
- Booking POST passes the merchant-configured travel-required policy and buffer to the trusted RPC; client-submitted travel policy is not authoritative.
- Explicitly grants trusted RPC execution to `service_role` and revokes browser/public execution on the new function signature.

## Review findings that remain release blockers
1. **Database not validated:** migrations have not been run in a disposable Supabase project. Check function overloads/signature grants, manager helper availability, RLS policies, table grants and SQL syntax against the actual schema.
2. **Generated database types are stale:** booking tables and RPC are absent from `src/types/database.ts`; dashboard/API use narrow casts in places. Generate types from the test schema after migrations apply.
3. **Rate limit and idempotency:** public booking POST has no durable abuse throttle or retry idempotency yet. Do not expose merchant testing broadly until these are implemented.
4. **Address retention:** customer address is stored both as plain text and JSON in the booking table. Review retention/access policy and remove redundant copy before live customer data.
5. **Availability/travel consistency:** slot availability is currently date/schedule/booking based and does not calculate the customer's route before showing slots. Submission estimates travel server-side and rejects conflicts; communicate that a selected slot can still fail final validation.
6. **Booking buffer semantics:** stored merchant buffer is now passed to booking creation; review the travel sequencing model against expected real-world service duration, drive time and the requested 15-minute traffic delay.
7. **End-to-end tests not run:** merchant schedule/blackout CRUD, booking form, availability, concurrent submissions, booking status transitions, RLS boundaries and published storefront flow remain unverified.
8. **No app checks available through GitHub file editing:** npm typecheck, lint and build have not been run. Do not claim build/test success.
9. **Merchant test environment not established:** this feature branch has not been merged or deployed, and no test database has been migrated. Merchants cannot yet be told to register/test booking websites.

## Milestone exit criteria
- Apply reviewed migrations in disposable/test Supabase environment and verify SQL/RLS/grants.
- Generate database types and run typecheck, lint and production build.
- Add durable rate limit and idempotency.
- Fix address minimization and document customer data access.
- Run happy-path and negative-path E2E tests, including overlap and concurrency.
- Confirm test merchant registration/store creation and a customer booking through published test storefront.
- Record evidence and close M8 only after all acceptance checks pass.

## Deployment boundary
Feature branch only. No merge, preview deployment, live migration or production deployment authorized by this batch.


## Follow-up source audit — 2026-12-17

### Defects found and corrected in the branch
- SQL migration had literal escaped newline tokens in the travel-buffer validation and permission statements, which would break SQL parsing. Replaced them with actual line breaks.
- Booking POST previously passed the browser's `travelRequired` flag into the trusted RPC and omitted the new buffer argument, despite calculating the authoritative merchant policy. It now passes `effectiveTravelRequired`, only supplies route estimate fields when merchant policy requires travel, and passes the merchant-configured `travel_buffer_minutes` (fallback 15).

Commits:
- `535edf61063c1783ff215d7dab533b9a6bf4d5ff` — SQL migration newline syntax correction.
- `3d89a66b9fae2516913f33017544e9171263cb15` — API/RPC merchant policy and buffer wiring.

### Source-only verification
- Re-read the updated migration and API files from the feature branch.
- Confirmed migration references the buffer parameter and no longer contains literal escaped newline tokens.
- Confirmed API passes merchant policy and buffer, and no longer passes the client travel flag as authoritative.
- GitHub Actions workflow runs were not returned for the checked commit. No local package scripts, Supabase test database, or browser E2E runner were available in this work session; SQL execution, typecheck, lint, build and E2E remain unverified.

### M8 remains open
These source corrections do not satisfy M8 exit criteria. Continue with durable abuse throttling/idempotency, privacy minimization, generated DB types, RLS/helper/permission validation, test DB migration, automated checks, and merchant/customer booking end-to-end verification. No merge, deployment, or live migration authorized.


## Follow-up M8 privacy and source review — 2026-12-17

### Private address storage minimization
- Booking foundation migration now stores the customer service address only in `customer_address_private` JSONB, rather than duplicating it in a plaintext `customer_address` column and JSONB.
- Trusted booking creation inserts the normalized address into the private JSONB field only.
- Merchant bookings dashboard now selects and renders the private JSONB address field. Access remains gated by the page's store owner/member authorization and database RLS.
- These are source-level changes only. Existing test/prod databases will need a carefully reviewed forward migration if the foundation migration was already applied; do not edit an applied migration in place in a live database. No live migration was executed.

Commits:
- `25003e15d435f427e43b98a69121d8f9bea13658` — remove duplicate address storage in booking foundation.
- `b6f559b3ee9c7132da3353fd3cbc727120f8e396` — dashboard reads private address field.

### New source review observations
- Public availability RPC is SECURITY DEFINER and should have its execution grants and owner reviewed on a real database; current source explicitly revokes PUBLIC and grants anon/authenticated.
- Booking dashboard member authorization allows owner/admin/manager roles; verify database helper `is_store_member` / `is_store_manager` definitions and membership policy in test DB.
- Customer address is still necessary for merchant service delivery; retention, deletion, and privacy notice policy remain unimplemented.
- Public POST has honeypot and request-body cap but no durable per-IP/store throttling or submission idempotency yet.

### M8 remains open
Next batch: add database-backed request throttling/idempotency (not process-memory limits), establish address retention/privacy handling, inspect and align generated DB types, then run migrations in disposable DB and execute automated plus browser-level acceptance tests. No merge/deployment/live migration authorized.


### Additional booking input validation
- Public POST now rejects appointment timestamps at or before server current time, avoiding obvious stale/past-date submissions before the trusted SQL schedule checks.
- Commit: `2ecbad6864d0e8aa4d3681df2b9383dc7bbb9a00`.
- This is request validation only; DB timezone/schedule/conflict checks remain authoritative.
