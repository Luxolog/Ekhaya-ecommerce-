# Booking M5 customer UI and request hardening — 17 Dec 2026

Branch: `security/booking-travel-privacy-20261217`

## Added in this batch

- `src/components/booking/BookingForm.tsx`: reusable client-side booking form with date selection, API-backed slot choices, customer contact/address details, optional notes, travel-required notice, submission feedback and honeypot field.
- Booking POST now enforces the 12 KB body cap against actual request text, even if Content-Length is absent or inaccurate.
- Route estimator adapter now rejects invalid endpoint URLs, non-HTTPS URLs and URLs containing embedded credentials.

## Integration requirement

The component is deliberately reusable and is not yet wired into a specific storefront product page. Integrate it only after confirming the actual service product/storefront page route and its data shape. Pass store UUID, slug, service product UUID and service name from trusted page data.

## Remaining risks / blockers

- No configured route provider credentials or live provider contract test.
- No rate limiting, abuse monitoring or idempotency key yet.
- No merchant schedule/blackout editor or booking calendar/status controls.
- SQL migrations and RPCs have not been executed against a disposable Supabase database.
- Generated Supabase database types do not yet include booking tables/RPCs.
- No local checkout was available for typecheck, lint, build or automated tests.
- Verify function grants for service role, manager helper schema references, timezone/date boundary behavior, travel buffer conflicts, and customer address retention before applying migrations.
- Customer address currently exists in both `customer_address` and `customer_address_private`; revisit retention/data-minimization design before production.

## Safety status

Code is committed to the feature branch only. No migration applied to a live database, no merge, no preview deployment and no production deployment.
