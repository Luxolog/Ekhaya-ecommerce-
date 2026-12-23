# Ekhaya Digital — Pilot Readiness Gates

This checklist is the release gate for the first real merchant pilot. A successful build or a healthy Render service is not sufficient to declare the platform pilot-ready.

## Platform scope
- Ekhaya Digital is the multi-merchant platform.
- Inganathi Driving Academy is the first merchant/pilot and must not be hard-coded as the only merchant.
- Test a second independent merchant account/store in staging to prove tenant boundaries and independent configuration.
- Merchants on Ekhaya Digital receive the agreed basic Elevate capabilities; merchant access and records must be tenant-scoped.

## Staging and safety
- [ ] Render staging service builds from the approved repository/branch and reports live/healthy.
- [ ] No Ekhaya Digital Vercel deployment or preview is used.
- [ ] Production/live systems, connected production domains and production data remain untouched until explicit `APPROVE`.
- [ ] Staging environment variables point to the intended dedicated Supabase project and never expose the service-role secret in client bundles.

## Merchant onboarding and tenancy
- [ ] New merchant signup, email verification, login, logout and password reset work end-to-end.
- [ ] Merchant can create a store within plan limits and configure name, logo, contact information, theme and delivery/payment preferences.
- [ ] Merchant A cannot read, edit, publish, unpublish or delete Merchant B's store, products, orders, customer records, settings, uploaded assets or payment credentials by changing IDs in requests.
- [ ] Anonymous visitors see only published stores and storefront-safe product fields; draft/private stores and private digital files remain inaccessible.
- [ ] A second merchant can onboard without Inganathi branding, slug, products, domain or settings being inherited.

## Storefront and sales
- [ ] Publish requires the applicable plan entitlement and at least one publishable product.
- [ ] Public storefront, product detail, collections, cart, quantity changes and remove-from-cart work on mobile and desktop.
- [ ] Checkout validates customer inputs and delivery/collection configuration and recomputes prices server-side.
- [ ] Test order is created once; retries do not duplicate orders or charge attempts.
- [ ] Order is visible only to its owning merchant and has correct item, customer, delivery, subtotal, fees and total values.
- [ ] Merchant can update fulfilment/status; customer-facing status does not falsely imply a payment or delivery occurred.

## PayFast and notification gates
- [ ] Merchant's own PayFast credentials are saved encrypted and are never returned to the browser or written to logs.
- [ ] Staging app URL and PayFast return/cancel/ITN URLs are correct and use HTTPS.
- [ ] Run sandbox payment success, cancellation, failure, amount mismatch, invalid signature, unknown reference and duplicate ITN tests.
- [ ] Verify provider-side ITN validation and database payment/order state transitions; payment status is never set by client input.
- [ ] Customer email and merchant notification delivery are tested. A queued message is not counted as delivered.
- [ ] Merchant SMTP configuration is encrypted, masked, tenant-scoped and verified before sending merchant-branded email; no silent corporate-sender fallback.

## Domains, plan controls and Elevate
- [ ] Domain TXT verification is tested with correct, missing, malformed and cross-tenant domain records.
- [ ] Domain verification is not confused with automatic DNS routing or SSL issuance; verify actual routing/SSL before claiming a custom domain is live.
- [ ] Plan limits are enforced in UI and database for stores, products, images, theme entitlements and any team seats.
- [ ] Trial expiry, downgrade and subscription payment lifecycle are tested or clearly kept out of pilot promises.
- [ ] Basic Elevate workspace/features are visible to eligible platform merchants and data/actions are scoped to their store.
- [ ] Elevate prospect conversion and merchant provisioning are tested for idempotency, verified identity and failure recovery.

## Evidence required before pilot approval
Record date, staging commit, Render deploy ID, test merchant IDs (never passwords or payment secrets), test order IDs, screenshots/observations, expected vs actual results, and unresolved failures. Run the staging smoke checks and database acceptance tests against an isolated staging dataset. Do not use real customer payments or production customer data during acceptance.

## Current known status (from source audit, not live transaction evidence)
- Next.js app, signup/login, merchant dashboards, store/product/catalogue routes, storefront/cart/checkout, PayFast start/ITN handlers and several SQL migration acceptance tests exist in the repository.
- Latest inspected Render staging deployment was based on the prior app commit; a documentation-only commit has triggered a new staging update, which must be confirmed complete before testing.
- Source documents explicitly list full subscription billing, trial expiry/downgrade automation and complete email delivery as unfinished.
- No verified end-to-end signup, second-tenant isolation, PayFast sandbox transaction, domain routing/SSL or customer email delivery evidence has yet been recorded in this run.

**Pilot status: NOT APPROVED until all critical security, onboarding, order, payment and merchant-isolation gates pass.**
