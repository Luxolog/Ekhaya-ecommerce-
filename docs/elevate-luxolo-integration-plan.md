# Elevate + Luxolo Workspace Integration

## Objective
Integrate the merchant-facing Elevate workspaces (Discover, Convert, Grow, Insights) and Luxolo guided assistance into the current Ekhaya Digital merchant application without disturbing the live Inganathi Driving Academy storefront.

## Isolated integration branch
- `integration/elevate-luxolo-workspace-20261220`
- Created from current `main`
- No production merge or deployment is authorized by this branch creation.

## Feature source references
- PR #59: Luxolo assistant, authenticated merchant store blueprint, readiness checklist, and separate SEO R49 promotion.
- PR #60: Elevate Convert proposals, client response flow, accepted-proposal invoice/sales path, invoice payment tracking, customer accounts/statements.
- Both source PRs are draft and diverged from main. Do not merge either wholesale without resolving its history and reviewing shared files.

## Integration guardrails
1. Keep all merchant data tenant-scoped and protected by existing Supabase auth/RLS.
2. Public Luxolo chat must not access private merchant/account information or mutate stores.
3. Store blueprint remains merchant-reviewed, explicitly confirmed, and unpublished until merchant separately publishes.
4. Convert proposals and invoices must derive state from client responses/payment events; do not fabricate paid/accepted states.
5. Keep Discover, Convert, Grow, and Insights as the product navigation; remove old six-workspace marketing shell from the final Elevate entry route.
6. Use Elevate/Luxolo customer-facing language; do not use the prohibited product term in UI copy.
7. Keep Inganathi's live storefront, domain routing, DNS, MX/email, and payment setup untouched.
8. Do not attempt Vercel deployments while quota is exhausted; no production deployment without explicit approval.

## Required implementation and validation sequence
- Inspect current main dashboard, Elevate route, auth/tenant middleware, and Supabase migration baseline.
- Integrate Luxolo assistant and builder against current dashboard APIs, resolving shared layout/dashboard conflicts.
- Integrate Convert routes, proposal/client response/invoice/payment/customer migrations in dependency order.
- Build a unified Elevate navigation and merchant home with Discover, Convert, Grow, Insights.
- Run typecheck, lint, production build, route/auth tests, migration replay, tenant-isolation/RLS acceptance, draft-store acceptance, proposal response/invoice/payment acceptance, and merchant workflow smoke tests.
- Verify the published Inganathi route remains unchanged by source diff and routing tests.
- Open a review PR from this branch when code integration and CI checks are complete. Do not merge or deploy automatically.

## Known current blockers
- PR #59 and PR #60 are drafts and each branch has diverged from main.
- Their integration requires deliberate file-level conflict resolution and full CI, not a simple merge.
- Provider and shared rate-limit secrets plus Supabase migration application may be required for live Luxolo/Convert tests; never commit secrets.
