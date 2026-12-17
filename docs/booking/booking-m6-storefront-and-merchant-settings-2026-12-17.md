# Booking M6 storefront integration and merchant settings — 17 Dec 2026

Branch: `security/booking-travel-privacy-20261217`

## Completed
- Verified actual public service/product detail route: `src/app/s/[slug]/products/[productSlug]/page.tsx`.
- Integrated `BookingForm` on product pages when `product_type` is `service` or `booking`; regular products retain Add to Cart.
- Travel requirement is currently read from service product metadata key `booking_travel_required`.
- Added `service_booking_settings` migration for merchant-configurable travel policy, origin and travel buffer.
- Added a store/status/time booking index to support merchant calendar/list queries.

## Still outstanding
- Build merchant UI for opening hours, blackout dates, booking list/calendar and booking status changes.
- Connect the API travel policy to the new settings table. Current POST still reads `settings.booking_travel_origin` from store JSON, so do not consider this migration wired end-to-end yet.
- Decide and implement customer address retention minimization; currently the foundation has duplicate address fields.
- Review booking foundation helper function schema paths and service-role RPC grants.
- Add rate limiting and idempotency.
- Validate migrations/RPCs in a disposable database, update generated database types, run `npm run typecheck`, lint and build. No tests/build have been run through the GitHub-only workflow.

## Deployment
Feature branch only. No live migration, merge, preview or production deployment.
