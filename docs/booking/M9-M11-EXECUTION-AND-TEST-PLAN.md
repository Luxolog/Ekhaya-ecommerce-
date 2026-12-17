# Booking M9–M11 execution and verification record

Branch: `security/booking-travel-privacy-20261217`

## M9 — Security and submission reliability (implementation in progress)
- Added service-role-only durable per-store request counter table and atomic counter RPC, one-minute window, 8 requests/client hash/store.
- Added service-role-only idempotency ledger keyed by store + client-generated UUID; repeated successful payloads return the original booking reference; key reuse with changed payload is rejected.
- Customer form retains the request UUID across retries and rotates it after a successful response.
- Existing request body byte cap, honeypot, field bounds, published store/service checks, merchant-authoritative travel policy, trusted travel estimate, and past appointment rejection remain.
- **Review caveats:** client identity currently hashes the first `x-forwarded-for` address and store ID. Configure/verify trusted proxy behavior before relying on it; a spoofable forwarded header can weaken limits. Ledger claim and booking creation are separate transactions, so a process crash can leave a `processing` row and a created booking without the reference being stored. This is not a fully atomic idempotency implementation yet.
- Add explicit Origin/CSRF policy before public pilot; JSON content-type causes browser preflight but is not itself a complete CSRF guarantee.
- Retention cleanup is intentionally not automatic. Define lawful business retention before deleting booking PII or ledger entries.

## M10 — Merchant/customer journey
- Existing customer date → available slot → booking request → reference journey retained.
- Existing merchant schedule, blackout, travel policy, booking list and status controls retained.
- Merchant lifecycle now permits requested → confirmed/declined/cancelled, confirmed → in_progress/cancelled, in_progress → completed/cancelled; terminal states cannot be reopened through this action.
- Merchant blackout datetime-local values are explicitly interpreted as South African UTC+02:00 local time.
- Still needs UI/browser validation of customer confirmation, merchant status updates, timezone display and availability refresh after status changes.

## M11 — Test environment and pilot readiness
No disposable Supabase project, credentials, local checkout, Node runtime, or browser test environment is connected to this execution. Therefore migrations, generated database types, lint, typecheck, build and end-to-end tests have **not** been run. Do not treat this branch as pilot-ready until the checks below pass.

### Test checklist
1. Apply all booking migrations in order to a disposable Supabase database; verify helper functions, RLS policies, SECURITY DEFINER owners/search paths, and service_role-only grants.
2. Generate Supabase database types from that test schema; remove/resolve booking-related `as any` casts where possible.
3. Run install, typecheck, lint and production build.
4. Test merchant signup/login, store creation, publish, service product setup, hours and blackout configuration.
5. Test public availability, normal request, merchant sees private customer details, and valid lifecycle transitions.
6. Verify rejection of unpublished store/service, invalid email/UUID/date, past slot, out-of-hours slot, blackout, overlap, insufficient travel buffer and malformed/oversized JSON.
7. Verify same idempotency key + same body returns same reference; same key + changed body returns 409; concurrent duplicate requests do not create duplicate appointments.
8. Verify rate-limit threshold, reset window, spoofed proxy header behavior and cleanup.
9. Verify public availability reveals only slots, anonymous users cannot query booking PII, unauthorized store members cannot mutate bookings, and manager permissions are enforced.
10. Verify DST/timezone handling, browser refresh/retry behavior, merchant/customer status synchronization and mobile UX.
11. Review PII retention, backups, incident response and customer-facing privacy notice.

## Release gate
M9–M11 are not considered fully closed until atomic idempotency is hardened, proxy/origin protections and privacy retention are reviewed, all migrations are applied in disposable test DB, CI checks pass, and E2E acceptance is documented. No merge, deployment, or production migration authorized by this record.
