# Ekhaya Digital + Elevate: Native Integration Milestones

## Target architecture
Ekhaya Digital is the single customer-facing platform, identity provider, merchant workspace, and dashboard. Elevate capabilities become native sections/tools inside the authenticated Digital dashboard. No separate customer-facing Elevate registration, login, or standalone workspace journey. Keep Digital multi-merchant and enforce each user's store membership and tenant boundaries. Inganathi remains a pilot merchant, not the platform scope.

## Milestone 1 — Architecture and codebase audit (completed 2026-12-24)
- Digital already has an authenticated `/dashboard` that loads the Supabase user, profile, stores, memberships, and subscription.
- Digital dashboard already advertises an “ELEVATE WORKSPACE” section and links to `/dashboard/elevate`; the native route must be inspected/implemented in Digital rather than sending customers to another domain.
- Elevate repository currently has a separate public marketing homepage at `src/app/page.tsx`, and a separate `/auth/bridge` route that redeems one-time codes and sets Supabase session cookies. This is not the desired customer-facing architecture.
- Digital currently contains `/api/elevate/launch` bridge logic that creates short-lived encrypted session handoffs. It should be removed from the user journey only after native integration and regression tests are complete.
- Preserve existing merchant, storefront, subscription, and account behavior. Do not change production/live data or deploy production.

## Milestone 2 — Inventory and map Elevate capabilities
- Enumerate all existing Elevate workspace routes, UI components, data access, and actions.
- Map each feature to a native Digital dashboard route/component and identify dependencies/data schemas.
- Flag anything that needs cross-tenant security review before moving.

## Milestone 3 — Native dashboard shell and navigation
- Implement Elevate sections inside Digital authenticated dashboard with Discover, Convert, Grow, Insights navigation.
- Maintain Digital branding, account state, and active merchant/store context.
- No external Elevate domain links or second login.

## Milestone 4 — Port/reuse Elevate functions
- Integrate existing module screens and server actions into Digital route structure.
- Adapt auth/data access to Digital's existing Supabase server client and account context.
- Keep user-approved publishing/actions behind explicit confirmation.

## Milestone 5 — Identity, tenant isolation, and permissions
- Use Digital's authenticated Supabase user as the sole identity.
- Derive store/merchant access server-side from memberships/ownership; never trust client-supplied tenant IDs.
- Verify admin, merchant owner, and store-member access boundaries.

## Milestone 6 — Regression and security tests
- Existing login, signup, dashboard, store creation, product/catalogue, subscriptions, and storefront paths remain functional.
- Elevate feature access requires Digital login; unauthorized and cross-tenant access is denied.
- Verify module navigation and actions, no second login, and no secret/token leakage.
- Remove or deprecate bridge paths only after tests confirm native flow.

## Milestone 7 — Staging acceptance
- Deploy to Render staging only.
- Test one platform account and multiple merchant/store contexts where available.
- Confirm the full journey from Digital login to every Elevate section with the same session.
- Production/live changes require explicit `APPROVE`.

## Execution rule
Close each milestone with code changes, tests/evidence, and a concise status before proceeding. Do not report a milestone complete based on planning alone.
