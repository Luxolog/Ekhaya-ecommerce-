# Booking M7 — Merchant booking management batch

Branch: `security/booking-travel-privacy-20261217`

## Added in this batch
- Merchant bookings dashboard at `/dashboard/stores/[storeId]/bookings`.
- Authenticated owner/admin/manager access check before displaying customer booking details.
- Booking list with contact/address, requested time, travel estimate and customer note.
- Merchant status controls for requested, confirmed, in progress, completed, cancelled and declined.
- Weekly opening-hours upsert by weekday, interval validation and active/closed flag.
- Blackout creation and removal with time-range validation.
- Booking page explains when booking tables are not yet available rather than silently showing an empty list.

## Validation and limitations
- Changes committed directly to the existing feature branch; no merge or deployment.
- GitHub-only file editing was used. npm typecheck, lint, build, migrations and live database/RLS behavior were not run.
- The dashboard depends on the booking foundation/settings migrations being applied in a test database.
- Existing RLS policies and manager helper function schema need SQL review before merchant credentials are tested.
- Travel policy is wired to the settings table in the next linked API change; the current submission RPC still fixes travel buffer at 15 minutes.
- Do not treat this batch as production-ready or open merchant testing until database validation, typecheck/build, rate limiting and privacy review are complete.
