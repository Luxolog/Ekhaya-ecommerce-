# Booking API review notes — M3/M4

Branch: `security/booking-travel-privacy-20261217`

## Added in this batch
- `GET /api/bookings/availability?store=<slug>&service=<uuid>&date=YYYY-MM-DD`
  Calls the public-slot RPC and returns only start/end timestamps. It never returns customer records or private merchant/travel details.
- `POST /api/bookings`
  Validates submitted details, loads a published store, calculates travel through the server adapter when enabled, then invokes the trusted creation RPC.

## Review findings / not yet production ready
- Availability endpoint currently relies on the SQL RPC for the 90-day horizon and schedule/booking conflict filtering. Confirm the SQL migration is applied to a disposable database and test the RPC result.
- Booking submit route has no durable rate limiter, idempotency token, or request-origin/CSRF policy yet. Add these before exposing a public booking form.
- Route estimate provider is still a configurable endpoint contract, not a selected or live vendor integration.
- Merchant travel origin currently reads `stores.settings.booking_travel_origin`; a protected merchant settings UI and validation are not implemented.
- RPC migration must be checked against the current schema and role/function grants in a disposable Supabase project. Confirm the trusted function is executable by the service role while anon/authenticated cannot execute it.
- Database type definitions do not yet include the new booking tables/functions. Update/regenerate after the migration has been verified.
- No automated tests or local Next.js build have been run from this remote GitHub-only execution session.

## Next implementation batch
1. Customer booking component: service/date selection, slot loading, customer/address form, submit, pending/error/success states.
2. Merchant dashboard booking list/calendar and schedule/blackout CRUD, secured by existing store membership checks.
3. Add server-side abuse controls and idempotent submission.
4. Add disposable-database SQL tests and API integration tests.
5. Apply migration only to a disposable environment after schema review. No production migration or deployment without explicit approval.
