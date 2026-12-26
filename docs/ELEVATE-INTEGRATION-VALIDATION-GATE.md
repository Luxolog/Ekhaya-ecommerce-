# Elevate Native Integration — Validation Gate

## Branch comparison
- Feature branch: `feature/elevate-native-integration-20261224`
- Base: `main`
- GitHub compare reports 11 commits ahead, 0 behind.
- Four native workspace route foundations are present: Discover, Convert, Grow, Insights.

## Critical finding fixed in branch
The four routes and account form query `public.elevate_accounts`, but no matching migration was found in the feature branch at the time of audit. Added migration `supabase/migrations/20261224180000_elevate_accounts.sql` to define the profile table, constraints, auth-user foreign key, unique user profile, RLS, and authenticated-user-only own-row policies.

## Security scope
- Profile records are scoped to the current Supabase auth user.
- RLS uses `auth.uid()` for read/insert/update and prevents changing ownership to another user.
- This profile table is not a replacement for store membership/tenant checks; future store-specific Elevate records must validate store membership server-side and apply store-level RLS.
- No service-role credential is used in client pages.

## Not yet validated
- Migration not applied to Supabase by this gate.
- No local checkout/runtime available through GitHub connector; typecheck, lint, build and route tests have not been run.
- `src/types/database.ts` does not yet include `elevate_accounts`; current routes use a temporary `any` cast for this table.
- Authentication redirect and RLS isolation have not been tested with real accounts.
- Render staging deployment and live route smoke test have not been run.
- No production changes or deployment.

## Required before staging
1. Review and apply the migration to the intended staging Supabase project only.
2. Regenerate/update Supabase Database types; remove `any` casts.
3. Run lint, typecheck, production build and route/auth tests.
4. Test two distinct users: each can CRUD only their own profile; cross-user read/update denied.
5. Verify existing Digital dashboard/storefront/merchant journeys still work.
6. Deploy to Render staging only after tests pass; smoke test all four native routes and profile save.
7. Keep separate Elevate bridge/public app out of the customer journey; do not remove old bridge code until native integration is accepted and regression tests cover it.
