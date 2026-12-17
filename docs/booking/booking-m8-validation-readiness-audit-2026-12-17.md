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
