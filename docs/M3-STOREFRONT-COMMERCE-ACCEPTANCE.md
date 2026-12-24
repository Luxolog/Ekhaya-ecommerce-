# M3 — Digital storefront, commerce & merchant operations

## Goal
Complete and verify the merchant-to-customer-to-merchant operating loop across all Ekhaya Digital tenants. Inganathi is a pilot tenant only; do not special-case it or let its branding/domain/data become platform defaults.

## Staging-only delivery
- Repository: Luxolog/Ekhaya-ecommerce-
- Hosting: Render staging only
- No production deployment, promotion, DNS change or production data migration without Luxolo's explicit APPROVE.
- Keep all tests and fixtures isolated; avoid cleanup that disables triggers or violates audit/event foreign keys.

## Existing implementation inventory (source-reviewed, not runtime accepted)
- Published merchant storefront and product/collection pages.
- Cart and customer checkout UI.
- Store-scoped order creation RPC with server-calculated shipping totals, customer/address capture, inventory checks and order items.
- PayFast payment-start, ITN validation/confirmation, failure handling and status lookup routes.
- Merchant order list/detail and fulfilment status controls.
- Store publish/draft control and custom-domain ownership verification.
- Payment credentials held in encrypted server-side store.
- Checkout acceptance SQL test exists for totals/shipping, order persistence, stock decrement and invalid/cross-store/draft/duplicate/oversell rejection.

## M3 acceptance gates
### A. Storefront
- Merchant A and B publish independent stores, products, themes, contact/shipping settings.
- Public storefront displays only published, tenant-owned products and correct store branding.
- Product details, collections, cart add/update/remove and empty-cart paths work on desktop and mobile.
- Unpublished store/product is inaccessible to anonymous customers.

### B. Customer order journey
- Checkout validates contact and delivery details, confirms cart contents and calculates totals server-side.
- Test successful order, invalid email/address, empty cart, stale/altered prices, cross-tenant product, draft product, duplicate product lines, stock race/oversell, shipping disabled, flat-rate and free-shipping threshold.
- Order and item snapshots persist correctly; stock is decremented atomically; no double order from repeated submission.
- Customer receives a clear order reference and payment/fulfilment state.

### C. Payment
- Verify merchant-scoped PayFast sandbox credentials and environment on Render staging.
- Verify generated checkout fields, amount/currency/order reference, return/cancel behavior and correct staging ITN callback URL.
- Validate provider ITN signature and server-side provider validation; test success, failure, cancel, wrong amount, duplicate ITN and replay/idempotency.
- Paid state is set only by verified provider confirmation; never via browser/manual shortcut.
- Verify unpaid retry/status journey without duplicate charge/order.

### D. Merchant operations
- Merchant sees only their own orders, customer details and order items.
- Payment state and fulfilment state are distinct; unpaid orders cannot be treated as paid.
- Merchant can view order details and move through valid fulfilment statuses; changes persist and are tenant-authorized.
- Verify order notifications are queued/idempotent and report actual delivery state. Merchant-branded email is not considered delivered unless merchant SMTP is verified and an end-to-end send succeeds; no fallback to Ekhaya corporate sender.

### E. Tenant security and runtime
- Two separate merchant accounts and stores.
- A cannot read/update B's products, orders, settings, credentials or customer records and vice versa.
- Test anonymous storefront access and privileged API/RPC abuse.
- Run migrations/acceptance scripts in isolated staging fixtures, inspect results, and safely clean up without disabling DB triggers.
- Render staging smoke test, logs and browser E2E evidence documented.

## Exit criteria
M3 is complete only when all gates pass in staging, database assertions and provider sandbox evidence are recorded, CI/build/typecheck pass, and no critical commerce/security defect remains. A merged PR or green build alone is insufficient.

## Current known caveats
The source contains substantial commerce/payment/merchant-order functionality, but the repo product-scope checkpoint explicitly says PayFast merchant credentials, staging callback/provider validation and end-to-end test order are not runtime verified. Merchant SMTP delivery, platform subscription billing/trial automation and custom-domain live routing/TLS are separate gaps and must not be claimed as M3-complete unless included in the agreed acceptance and verified.
