# Native Elevate Port Map — Milestone 3 preparation

Audit ref: `feature/elevate-native-integration-20261224`

## Digital-native foundation already present on this branch
- `src/app/dashboard/elevate/page.tsx`: authenticated Digital dashboard page, calls Supabase `auth.getUser()`, redirects unauthenticated visitors to `/login`, reads account from `elevate_accounts` using the current user ID, renders Discover / Convert / Grow / Insights overview and a business profile form.
- `src/app/dashboard/elevate/elevate-account-form.tsx`: business profile form saves `user_id` from the signed-in Supabase user and upserts business name, optional URL, platform and onboarding status. Validates URL and requires current auth session.
- `src/app/dashboard/page.tsx`: Digital dashboard already links to `/dashboard/elevate`.

## Existing feature route gaps
The following native subroutes were checked and are not present on this integration branch:
- `/dashboard/elevate/discover`
- `/dashboard/elevate/convert`
- `/dashboard/elevate/grow`
- `/dashboard/elevate/insights`

Elevate repo's currently verified public `src/app/page.tsx` is a marketing/feature overview. It advertises visibility audit, brand studio, SEO optimiser, Google visibility, content studio, and performance insights but does not itself establish that authenticated module implementations exist. Workspace implementation routes/data/actions remain to be located and verified.

## Route-to-module implementation map
- Discover: business profile + future verified visibility audit, brand positioning, SEO assessment.
- Convert: approved customer messaging, offer/content assets, conversion workflow; no fabricated leads or metrics.
- Grow: content plan and optional authorized Google/business-channel workflows.
- Insights: real data-source connection and metrics only; empty state until verified data arrives.

## Security/behavior requirements
- All module pages live under Digital's authenticated dashboard route tree.
- Reuse Digital's Supabase server client and current identity.
- Resolve store/merchant scope from server-side ownership/membership when module data is store-specific.
- Profile-level Elevate records remain scoped to authenticated user; store-specific records must also include/validate store scope.
- No customer-facing Elevate domain redirects, signup, or second login.
- External integrations and publishing require explicit authorization/approval.

## Milestone status
Milestone 3 (native workspace foundation) exists in source on this branch, but it is not independently verified as deployed or complete. Milestone 4 (real module functionality) remains open. This document maps existing code and gaps; it does not claim functional module completion.
