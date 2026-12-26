# Ekhaya Digital — One-login Merchant Setup, Discoverability & Growth Execution

## Goal
Deliver one cohesive multi-merchant platform where one login gives every merchant their complete business workspace. A merchant signs in, lands in their own dashboard, creates/configures their website or store, sees setup progress continuously saved, completes readiness checks, and publishes when ready. Discoverability and Elevate are native dashboard capabilities—not a separate product or pre-onboarding upsell.

## Guardrails
- Repository: Luxolog/Ekhaya-ecommerce-
- Continue from native Elevate integration foundations (commit 19474fa293e55f654d0e067c6aecbd7260e6b689).
- Multi-merchant platform scope; Inganathi is pilot merchant only.
- Tenant-scoped data, settings, feeds, content, analytics, campaigns and assistant context.
- Reuse existing auth, store, product, subscription, domain and Elevate foundations; audit before changing.
- Render only for Ekhaya Digital. Staging only. No production deployment, promotion, live changes or merge without Luxolo's explicit APPROVE.
- Never claim external services have connected, submitted, indexed, approved or synced without a real verified integration result.
- Save progress incrementally and recover drafts on next login. Do not lose merchant work on navigation, session expiry, reload or interrupted setup.

## Journey / acceptance gate
1. Merchant signs in once using Ekhaya Digital identity.
2. Authenticated user lands on their own tenant-aware dashboard.
3. Dashboard offers a guided create/setup journey for store or website.
4. Merchant can complete business profile, branding, theme, pages, products/catalogue, domain, shipping/returns, payments/checkout where applicable, contact details, SEO and discovery settings.
5. Each step autosaves to persistent tenant-owned storage; show clear saved/saving/error/offline states and last-saved timestamp. Restore incomplete setup after logout/login.
6. Readiness checklist explains blockers, warnings and optional improvements; allow navigation to fix each item.
7. Preview private/draft storefront, test core flows, and publish only after merchant action and mandatory checks.
8. After setup, dashboard retains the same tools and surfaces Discoverability and Elevate alongside store management. Elevate suggestions require merchant review/approval before changing/publishing content.
9. Support multiple stores/sites per account only where current data model and plan allow; never leak or silently cross-link tenants.

## Milestone A — Audit and preserve
- Audit current auth redirect, dashboard, merchant/store ownership, onboarding routes, profile/account tables, drafts, store publishing, domain routing, product/collection metadata, Elevate account/context, migrations, tests and staging service configuration.
- Map existing functionality and reuse; identify gaps before coding.
- Confirm correct existing Render staging service and its environment; do not create another staging service or use Vercel.

## Milestone B — Persistent setup journey
- Add or extend tenant-owned onboarding/setup progress records with safe RLS and server-side authorization.
- Define versioned setup steps and completion/readiness statuses; distinguish required, optional, skipped and blocked.
- Implement debounced autosave and explicit save-state feedback; handle retries, duplicate requests, partial failures and stale sessions.
- Resume unfinished setup at dashboard after login; do not force a merchant to restart.
- Keep unpublished storefront private; make preview available to owner/authorized staff.
- Validate publish checklist and explicit merchant publish action; keep draft and published state distinct.

## Milestone C — Automatic technical SEO
- Store/product/collection SEO titles and descriptions, editable overrides and sensible generated defaults.
- Clean stable product/collection URLs, correct tenant/domain canonical URLs, Open Graph metadata and social preview.
- XML sitemap per merchant/domain with published, indexable content only.
- Safe robots/index/noindex defaults; never expose private, draft, invalid or unpublished pages.
- Product/breadcrumb/organization structured data using actual product, price, currency and availability values; omit unknown fields rather than invent.
- Image alt text field and missing-alt audit.
- Preview/test rendered metadata and sitemap per tenant.

## Milestone D — Google discovery and product feeds
- Merchant-specific Google Merchant Center-compatible product feed generation or secure downloadable feed.
- Include eligible published product title, description, URL, image, price/currency, availability, condition, brand and GTIN/MPN when supplied.
- Feed must reflect database/storefront state; regenerate on product/price/availability changes and offer safe scheduled refresh.
- Validate missing/invalid fields and show merchant-actionable feed diagnostics.
- Search Console verification and sitemap submission guidance/integration where supported.
- Merchant Center onboarding, shipping/returns requirements and approval status explained honestly.
- Feed endpoint and data access must be tenant-safe; public feed only exposes intentionally published eligible products.

## Milestone E — Merchant Discoverability dashboard
- Add native Discoverability & SEO workspace to merchant dashboard.
- Show actual setup/indexing readiness, sitemap/feed status, published product count, SEO completeness, missing titles/descriptions/alt text, validation errors and action links.
- Explain which statuses are local checks vs require Google connection/verification/indexing.
- Provide useful empty states and next steps; no fabricated ranking, traffic or approval claims.

## Milestone F — Elevate-guided improvements
- Integrate Discover, Convert, Grow and Insights into the merchant dashboard as native workspaces.
- Elevate uses the signed-in merchant's own store/product/analytics context only.
- Suggest SEO content, product descriptions, alt text, category/collection organization, feed fixes and practical visibility/growth actions.
- Ground recommendations in actual data; flag assumptions and avoid invented product specifications or unsupported claims.
- Merchant reviews/approves generated content before save/publish. Never silently edit live content.

## Milestone G — One-login merchant toolkit and competitiveness
- Keep store builder, catalogue, orders/customers, domain/publishing, payments, SEO/discovery, marketing, analytics and Elevate within one authenticated merchant workspace.
- Identify gaps versus Shopify and vesse.co.za based on real current product features; prioritize core merchant jobs and reliable onboarding over superficial feature-count claims.
- Design for clear South African merchant onboarding, accessible responsive UI, transparent plan/limits and straightforward setup.

## Milestone H — Verification
- Automated tests for auth redirect, progress persistence/resume, step validation, publish gates, SEO output, sitemap filtering, feed fields, autosync, Elevate approvals and RLS/tenant isolation.
- Test at least two merchants with distinct products, domains/settings and progress; prove no cross-tenant read/write/feed/canonical leakage.
- Test reload, sign-out/sign-in, interrupted saves, errors, draft preview, unpublished access denial and publish action.
- Run repository typecheck/build/tests and fix scoped defects.
- Verify staging only on existing Render service and document actual test results, blockers and staging URL.
- No production rollout absent explicit APPROVE.

## Execution reporting
For every milestone record: audited files/features reused, files/migrations changed, implementation status, test commands/results, remaining blockers and evidence. Mark complete only after implementation and acceptance tests pass.
