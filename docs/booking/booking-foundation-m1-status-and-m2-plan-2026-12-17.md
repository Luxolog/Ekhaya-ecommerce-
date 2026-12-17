# Ekhaya Hub booking foundation — M1 status and next execution

Branch: `security/booking-travel-privacy-20261217`
Foundation migration: `20261217130000_create_service_booking_foundation.sql`

## Implemented in this commit
- Added weekly merchant booking hours with per-day open/close times and slot interval.
- Added blackout windows for merchant time off and blocked periods.
- Added booking records with service/product, customer contact, required address, appointment window, lifecycle status, private address snapshot, and trusted travel-estimate snapshot fields.
- Added indexes for booking availability/conflict lookups.
- Enabled RLS and merchant/member policies for schedule, blackout and booking management.
- Public availability function returns only start/end timestamps; it does not return customer or merchant address.
- Public callers cannot directly insert or delete booking records.

## Important implementation boundaries
- This is the database foundation and public slot lookup only. It is not yet a complete customer booking feature.
- The migration has not been applied to any database and has not been validated against a disposable Supabase instance.
- No server-side route estimator is integrated yet. Do not accept travel duration from the browser as trusted input.
- A secure booking-creation RPC/API must validate store, published service, customer details/address, duration, trusted route estimate, travel buffer, schedule/blackout, and slot conflicts atomically.
- The slot query currently accounts for persisted travel windows of existing bookings. It cannot account for the new customer's own travel duration until the server-side estimator contract is implemented.
- Customer storefront booking UI, merchant calendar/settings UI, notifications, cancellation/reschedule flow, and end-to-end tests remain outstanding.

## Next milestone: M2 secure booking submission
1. Choose and integrate a trusted server-side route/duration estimator, with secrets kept server-side.
2. Build a shared server-only availability calculation used by slot lookup and booking submission; fail closed when routing estimates fail.
3. Implement booking creation with concurrency-safe locking and a second availability check at submission.
4. Ensure public API responses never expose customer addresses, provider credentials, or stored route metadata.
5. Add server-side validation and tests for travel overlap, duration, blackout, timezone, service/store status, and simultaneous requests.
6. Then implement customer booking UI and merchant calendar, and run full acceptance checks in a disposable environment.

## Safety
No production migration, merge, or deployment is authorized by this document.
