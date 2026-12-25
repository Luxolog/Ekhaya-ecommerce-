# Milestone 4 — Discover Foundation

## Delivered in integration branch
- Added authenticated native route `/dashboard/elevate/discover`.
- Uses Digital's server Supabase client and redirects unauthenticated users to `/login`.
- Loads Elevate account profile by the current authenticated user ID.
- Displays business identity, optional website, platform, and onboarding status.
- Adds clear readiness checks for business profile, website, external search/business-profile data, and audit readiness.
- Explicitly distinguishes profile checks from a real automated visibility audit; no fabricated score, rankings, leads, or performance metrics.

Commit: `5afc09a77eea8146681d75eed69af829c737e4a3`
Branch: `feature/elevate-native-integration-20261224`

## Not yet complete
- Automated website crawl and accessibility/SEO checks.
- Search engine / Google Business Profile provider connections.
- Evidence-based audit scoring, findings persistence, and actionable recommendations.
- Build/test/deploy verification; this code is committed to the feature branch and not deployed.
- Verify that `elevate_accounts` migration and RLS policy exist and are safe for the intended account/store model.

## Acceptance criteria
1. Signed-out visitor is redirected to Digital login.
2. Signed-in user sees only their own Elevate profile.
3. No user/store ID from the browser can select another merchant's profile.
4. Empty profile shows a setup state; no mock audit scores are presented.
5. Digital dashboard and existing merchant/store routes remain unchanged.
6. Real audit result is withheld until data-source integration and testing are complete.
