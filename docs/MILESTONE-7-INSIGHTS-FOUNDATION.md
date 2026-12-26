# Milestone 7 — Insights Foundation

## Delivered in integration branch
- Added authenticated native route `/dashboard/elevate/insights`.
- Uses Digital's existing server-side Supabase session; signed-out visitors redirect to `/login`.
- Reads profile scoped to current authenticated user.
- Lists commerce, website analytics, search visibility, and reporting readiness.
- Clearly identifies absent integrations and does not fabricate traffic, sales, conversion, search ranking, or trend data.

Commit: `2985d32ee48b3324ca56efdb5dd6bd57b11c226c`
Branch: `feature/elevate-native-integration-20261224`

## M7 foundation complete; platform acceptance still open
The four native workspace route foundations now exist in source: Discover, Convert, Grow, Insights. This does not mean Elevate is feature-complete or pilot-ready.

## Outstanding platform acceptance
- Confirm and audit the `elevate_accounts` migration, uniqueness, and RLS.
- Replace unsafe/weakly typed database access where possible with generated schema types.
- Implement real Discover audit, Convert offer/lead workflow, Grow content/calendar/publishing, and Insights integrations/reporting.
- Test profile persistence and all routes with authenticated and unauthenticated sessions.
- Test cross-merchant isolation and existing Digital storefront/dashboard regressions.
- Run lint/typecheck/build and resolve failures.
- Deploy only to Render staging after verification; no production deployment.
