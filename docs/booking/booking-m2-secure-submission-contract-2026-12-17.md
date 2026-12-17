# Booking M2 — secure submission acceptance and integration contract

Branch: security/booking-travel-privacy-20261217
Migration: 20261217140000_add_trusted_booking_submission_rpc.sql

## This batch
Adds a trusted backend-only booking submission RPC with input validation, published store/service checks, merchant schedule validation, blackout and conflict checks, and store-scoped advisory locking. The function stores the customer address and server-provided route estimate as private booking data. It revokes direct execution from browser roles.

## Critical caveat
This SQL is an implementation draft committed for review, not verified production-ready code. It must be syntax-checked and applied only to a disposable database first. In particular, verify the function body and timezone/schedule boundary calculations, and ensure the caller can invoke it only from a server-side service-role path. Never expose service-role credentials to the browser.

## Required server API contract
1. Receive customer/service/store/time and address from the browser.
2. Validate request shape and rate-limit public submission.
3. Resolve store/service server-side; reject unpublished/invalid records.
4. If travel is enabled, call a trusted route provider from server-only code. Never accept client-supplied travel minutes or provider metadata as authoritative.
5. Fail closed if routing is unavailable or estimate is invalid.
6. Invoke the restricted booking RPC with trusted estimate metadata.
7. Return only booking confirmation/reference and safe status; do not return private address, estimate reference, or merchant origin.
8. Queue confirmation notifications only after successful booking creation.

## Acceptance tests still required
- Valid booking without travel requirement.
- Valid booking with trusted route estimate + 15-minute buffer.
- Missing/invalid customer address.
- Invalid email/name/phone inputs.
- Unpublished store/service or wrong store/service association.
- Duration outside supported bounds.
- Outside hours, off-interval start, blackout overlap.
- Existing service interval overlap.
- Existing booking travel-window overlap.
- Simultaneous same-slot requests: exactly one succeeds.
- Route provider failure: no booking created.
- Anonymous/authenticated cannot execute submission RPC directly.
- Customer address and estimate metadata never appear in public availability or storefront response.

## Not yet built
- Actual server route/provider integration.
- Customer-facing booking form and slot picker.
- Merchant booking calendar, schedule editor and blackout management UI.
- Notification queue integration, cancel/reschedule workflow.
- Automated SQL/API/UI tests and disposable database run.
- Full milestone acceptance and readiness review.

No production migration, merge or deployment is authorized.
