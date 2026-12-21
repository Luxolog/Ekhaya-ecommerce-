# Ekhaya Digital Merchant Commerce Parity Roadmap

Date: 2026-12-21
Repository: Luxolog/Ekhaya-ecommerce-
Feature branch: feature/merchant-commerce-parity-20261221

## Canonical subscription plans (owner-confirmed)

| Plan | Monthly price | Product limit |
|---|---:|---:|
| Free | R0 | 5 |
| Starter | R89 | 30 |
| Growth | R149 | 70 |
| Business | R199 | 250 |

These are authoritative product limits. Do not substitute the previous R149/100 or R199/500 limits. Public page fallback data is updated in this branch; production plan rows in Supabase must also be reconciled before deployment.

## Requested capabilities

1. Store templates and drag-and-drop Studio
   - Template gallery with mobile/desktop preview
   - Visual page editing for sections, text, images, colours, typography, spacing and layout
   - Save drafts, preview unpublished changes, publish/rollback
   - Theme/schema validation and safe storefront rendering
2. Fulfilment at checkout and merchant order management
   - Courier delivery, PAXI, Pudo and customer collection
   - Merchant-configurable shipping methods, charges, service area and collection instructions
   - Provider API/label/tracking integration only where credentials and supported APIs are available
   - Persist selected fulfilment method, quote and tracking status on order
3. Discounts, bundles and promotions
   - Fixed/percentage coupons, expiry, minimum spend, usage limits, eligible products/collections
   - Sale pricing, bundles and buy-X-get-Y rules
   - Server-side validation and order-line price snapshots; never trust client-calculated totals
4. Analytics and email campaigns
   - Store dashboard: visits, product views, carts, orders, sales, conversion, best sellers and campaign outcomes
   - Event tracking with tenant isolation, consent/privacy-aware handling and deduplication
   - Campaign editor, recipient segmentation, preview/test send, scheduling, unsubscribes and delivery status
   - Email provider configuration, rate limits and suppression list required before sending live campaigns
5. Customer accounts, loyalty and abandoned carts (higher tiers)
   - Customer registration/sign-in, saved addresses, order history and account data export/deletion
   - Loyalty ledger, earn/redeem rules, balance and transaction history
   - Abandoned-cart detection, consent-safe scheduled email reminders, signed recovery link, suppression after purchase/unsubscribe
6. Bookings and digital products
   - Merchant service catalogue, duration, availability, capacity, blackout dates, booking status, confirmation/reminders and cancellation rules
   - Digital file product, private storage, paid-order entitlement, expiring/signed download URL, download limits and revocation/refund handling

## Plan entitlements proposal

- Free: core store, 5 products, basic templates, manual collection/offline fulfilment; limited booking/digital product trial only if the merchant and platform policies support it.
- Starter R89: 30 products, visual Studio, basic promotions, standard fulfilment methods, basic campaign tools.
- Growth R149: 70 products, advanced promotions/bundles, customer accounts, analytics, loyalty starter, abandoned-cart recovery, bookings and digital products.
- Business R199: 250 products, all Studio features, advanced analytics/campaign segmentation, full loyalty and recovery controls, bookings and digital product capabilities.

Feature gates must be enforced server-side, not just hidden in the UI. Final provider charges and plan-specific usage quotas should be configurable by platform admin.

## Implementation sequence

### M1 — Foundation & merchant design
- Reconcile plan records and shared entitlement checks
- Add store theme/template schema, Studio draft/publish lifecycle and preview
- Tenant isolation, audit events, validation and feature-flag tests

### M2 — Checkout fulfilment
- Shipping/collection settings and checkout selection
- Persist order fulfilment, provider adapters, tracking and merchant fulfilment view
- Test delivery/collection totals and edge cases

### M3 — Promotions
- Coupon, sale, bundle and buy-X-get-Y data model
- Server-side pricing engine, admin UI, order snapshot and abuse prevention tests

### M4 — Analytics & campaigns
- Event pipeline and merchant analytics views
- Campaign creation/preview/test send/recipient consent/unsubscribe
- Scheduled abandoned-cart recovery with duplicate/suppression protections

### M5 — Customer retention
- Customer account experience and privacy controls
- Loyalty ledger and redemption rules
- Tier gates and purchase/return/refund consistency tests

### M6 — Bookings & digital products
- Booking inventory, availability, booking lifecycle and email notifications
- Secure digital delivery with entitlement checks and download limits
- End-to-end checkout/refund/expiry tests

## Acceptance requirements

- Build and TypeScript checks pass; no production deployment without explicit approval.
- Every merchant-scoped query and storage path is tenant-isolated and covered by tests.
- Plan entitlements are checked in API/server actions and UI.
- Checkout amounts, discounts, shipping and order totals are calculated server-side.
- Third-party provider features remain clearly marked as unavailable until credentials, contract/API support and sandbox tests exist.
- Email and payment flows are tested in sandbox first; secrets never enter client bundles.
- Feature is not called complete until real merchant end-to-end tests and acceptance evidence are recorded.

## Deployment constraints
- Do not deploy to Vercel.
- Ekhaya Digital deployment target is Render only.
- No production deployment without explicit owner approval.
