# Ekhaya Hub — Milestone 3 Pilot Acceptance

## Release rule

Do not invite merchants or customers to use checkout until every critical acceptance case below passes in an isolated staging environment. Do not run test orders, EFT confirmations, or payment callbacks against the production Supabase project.

Current implementation branch: `test/milestone-3-pilot-acceptance`  
Base: `fix/eft-rpc-types-and-stock-safety`  
Production database: `rlylfwvxxdxzmicxjbiy` — read-only for this milestone until separately approved.

## Environment gate

- [ ] Dedicated non-production Supabase database with the branch migrations applied.
- [ ] Preview deployment explicitly configured to use only that non-production database.
- [ ] Confirm preview callback/return URLs point to the preview app, not the production canonical URL.
- [ ] PayFast sandbox merchant credentials configured in the isolated test store.
- [ ] SMTP test delivery verified using the existing Ekhaya sender configuration, without emailing real customers.
- [ ] Expired-stock scheduler endpoint and repository secrets verified in the isolated environment.
- [ ] Seeded test store, products, stock, merchant account and customer mailbox.

**Database status: READY FOR STAGING TEST DATA.** The separate project `bbhuplohlpxhyqvoiwel` in the Ekhaya Central Platform account is being used as temporary staging. Its existing Hub foundation was reconciled rather than reset. All 50 migration files in this branch now have corresponding applied migration names. The Supabase migration history contains 51 entries because `demo_store_management` was safely applied twice during recovery; the migration is idempotent and no demo seed records were created because the staging Auth project has no users. No tables were dropped or overwritten. Main tables inspected (`auth.users`, `stores`, `products`, `orders`, `order_items`, `payment_transactions`, `payment_provider_connections`, `notification_queue`, `analytics_properties`, `website_analytics_events`) all contain zero rows.

**Browser acceptance status: BLOCKED — preview isolation partially prepared, no deployment created.** Branch-specific Preview variables now point `test/milestone-3-pilot-acceptance` to the staging Supabase URL and its publishable key. The PayFast start route now prefers the current Vercel preview deployment URL for return/callback URLs, rather than inheriting the production canonical URL. Transactional email now uses only `PREVIEW_SMTP_HOST`, `PREVIEW_SMTP_USER`, `PREVIEW_SMTP_PASSWORD` and optional `PREVIEW_SMTP_PORT` in Preview; it will not fall back to shared/production SMTP credentials. These preview SMTP variables are not configured, so preview email sends remain safely disabled.

The app's server admin client still requires `SUPABASE_SECRET_KEY`, which is not configured for Preview. A staging-only Supabase secret key must be added securely in Vercel for this branch; do not copy the production secret. Also required: isolated PayFast sandbox credentials for the test store, staging-only SMTP test mailbox settings, and verification of scheduler secrets. No preview deployment was created.

A read-only staging RPC privilege check confirms the customer checkout calls `place_storefront_order_v2` and `record_storefront_eft_order`, which are executable by the public storefront roles. Payment-confirmation and stock-expiry RPCs are not executable by anonymous or authenticated roles; merchant EFT confirmation and fulfilment updates require authenticated access. These privilege checks do not replace browser acceptance tests.

## CI evidence

- Initial Milestone 3 branch commit `fc8eae679f42d178d5309ff3e05f8ef1b7116e6e` completed GitHub Actions run `49616948085` successfully.
- After staging compatibility fixes, commit `4f4616fbe732a20600a570578e94837ccbcf1569` completed GitHub Actions run `49620493278` successfully.
- All five jobs passed on the latest code run: `verify`, `storefront-payment-safety`, `hub-release-migration-replay`, `demo-store-migration-smoke`, and `analytics-migration-smoke`.
- Compatibility fixes in this branch make the order-notification dedupe key additive, safely skip absent legacy RPC revocation, conditionally seed demo-owner data, create the shared analytics event base table, add missing storefront profile columns, and drop/recreate the checkout RPC when its OUT columns change.
- The database migration reconciliation is complete, but CI tests are isolated PostgreSQL tests—not browser-based end-to-end tests against the staging Supabase project, PayFast sandbox or SMTP.
- Branch-specific Preview Supabase URL and publishable key have been added. Preview PayFast return URLs are now based on the current preview deployment. Preview transactional email is isolated from shared/production SMTP and requires explicit `PREVIEW_SMTP_*` settings.
- No Preview deployment has been created. The staging-only `SUPABASE_SECRET_KEY`, PayFast sandbox credentials, and isolated test SMTP settings are still missing.
- The storefront payment job passed EFT idempotency, delivery-quote totals, authorization and stock-release acceptance SQL.
- The Hub release job passed migration application, repeat replay, PayFast sandbox contract checks, checkout totals, stock, EFT and order-email claim acceptance SQL.
- These are isolated PostgreSQL CI tests, not browser-based end-to-end tests against Supabase, PayFast sandbox or SMTP.

## Acceptance cases

| ID | Scenario | Expected result | Status |
|---|---|---|---|
| CART-01 | Add products, change quantities, remove items | Cart totals update correctly and persist for the store | Not run — staging blocked |
| CART-02 | Submit altered client-side price or invalid quantity | Server uses catalogue prices and validates quantities; client values cannot set the charged total | Not run — staging blocked |
| CHECKOUT-01 | Collection order | Collection details shown; no delivery fee added | Not run — staging blocked |
| CHECKOUT-02 | Flat-rate delivery | Server-calculated delivery fee and total are correct | Not run — staging blocked |
| CHECKOUT-03 | Free-delivery threshold | Fee is removed only when the configured threshold is reached | Not run — staging blocked |
| CHECKOUT-04 | Delivery-quote order | Order remains unpaid; merchant must confirm delivery fee before payment | Not run — staging blocked |
| EFT-01 | EFT order placed | Correct bank details/reference shown; order remains unpaid pending merchant confirmation | Not run — staging blocked |
| EFT-02 | Merchant confirms EFT | Authorized confirmation changes payment state once; duplicate confirmation has no duplicate effect | Not run — staging blocked |
| EFT-03 | Unauthorized EFT confirmation | Request is rejected and order remains unpaid | Not run — staging blocked |
| PAYFAST-01 | Valid sandbox payment | Signed, server-validated callback with matching amount confirms the order | Not run — sandbox unavailable |
| PAYFAST-02 | Wrong amount, merchant, signature or invalid source | Callback is rejected; order remains unpaid | Not run — sandbox unavailable |
| PAYFAST-03 | Duplicate successful callback | Payment confirmation remains idempotent; no duplicate stock or email side effects | Not run — sandbox unavailable |
| STOCK-01 | Failed/cancelled/expired unpaid order | Reserved stock is released exactly once | Not run — staging blocked |
| STOCK-02 | Paid order | Stock is not released by unpaid-order expiry; fulfilment remains available | Not run — staging blocked |
| EMAIL-01 | Order placement | Customer and merchant notifications are sent once; failed sends remain retryable | Not run — SMTP test blocked |
| EMAIL-02 | Payment confirmation and fulfilment updates | Correct customer receives each event once | Not run — SMTP test blocked |
| FULFIL-01 | Merchant processes an unpaid order | Dispatch/delivery actions remain blocked until payment is confirmed | Not run — staging blocked |
| FULFIL-02 | Paid order fulfilment | Merchant can update status/tracking; paid order cannot be cancelled through the unpaid cancellation path | Not run — staging blocked |
| AUTH-01 | New merchant registration, email verification and login | Account is created, verification link works, and verified merchant can sign in | Not run — staging blocked |
| AUTH-02 | Business onboarding | Workspace/store is created for the authenticated merchant only | Not run — staging blocked |

## Required evidence to mark a case passed

For each test, record the environment URL, test account/store, steps, expected result, actual result, timestamp, and relevant sanitized application/database logs. Never include passwords, API keys, payment credentials, or customer personal data in the evidence.

## Known implementation note

The cart copy was corrected in this milestone branch: it now directs customers to review the store's configured collection, delivery and payment options and clarifies that an order is not marked paid until payment is confirmed.

## Exit criteria

- Every critical case passes in isolated staging.
- No duplicate payment confirmation, email notification, stock release, or merchant confirmation is observed.
- No unpaid order can be dispatched or delivered.
- Customer and merchant journeys are verified in a real browser.
- Remaining defects are fixed and CI passes on the final candidate commit.
- Production migration, merge, and deployment remain separate approval-gated operations.
