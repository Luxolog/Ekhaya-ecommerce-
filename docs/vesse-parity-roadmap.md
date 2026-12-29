# Vesse Feature Parity Roadmap — Ekhaya Digital Staging

**Branch:** `feature/rebuilt-theme-engine-staging-20261227`  
**Scope:** Staging only. No production deployment or Render service-setting changes authorized.  
**Comparison basis:** Vesse public feature, payment, pricing, help and guide pages reviewed during parity research. This is a capability comparison, not a claim every Vesse behavior was independently tested.

## Status definitions
- **Foundation present:** Relevant code/configuration exists; full behavior still needs acceptance testing.
- **Partial:** Some related functionality exists, with meaningful capability or UX gaps.
- **Not verified:** Repo scan did not establish complete implementation; inspect/test before calling it missing.
- **Confirmed gap:** Directly inspected code does not provide the capability described.

## Milestones

### M0 — Reliability and acceptance gates (P0)
Build a repeatable staging test flow for merchant setup, storefront, cart, checkout, order creation, payment, merchant order handling and customer notification. Report separately: committed, CI/build passed, Render deployed, browser/runtime tested. A code label or mock preview alone never qualifies as complete.
**Acceptance:** Evidence records environment, steps and expected/actual outcomes; failures block completion claims.

### M1 — Real Store Studio and section-based editing (P0)
**Current:** `src/app/dashboard/stores/[storeId]/design/theme-studio.tsx` is a theme picker, image upload and save form—not a drag/drop page canvas or section editor. `src/lib/storefront-theme-engine/registry.ts` defines three layout families and a limited section vocabulary. Registry entries and preview cards don't prove distinct published storefronts.
**Deliver:** Visual page canvas and live preview; add/remove/reorder sections; edit text/images/CTAs/collection/product sources/visibility; save draft separately from publish; actual merchant data in preview; responsive mobile/desktop preview; server-enforced plan gates.
**Acceptance:** Merchant can create, edit, reorder, preview, save, reload and publish; changes persist and published page matches preview on desktop and mobile.

### M2 — Checkout, payments and order lifecycle (P0)
**Current foundation:** Checkout RPC, shipping totals, PayFast start/status/ITN, EFT instructions and merchant order dashboard exist. Full flow still requires testing.
**Deliver/harden:** Guest checkout and validation; authoritative server price/stock/quantity; shipping/final total consistency; PayFast success/cancel/failure/retry/delayed and duplicate callbacks; EFT pending and merchant confirmation; order confirmation and lifecycle emails; idempotency/reconciliation; customer tracking and fulfillment notifications.
**Acceptance:** Success/failure/cancel/retry/EFT edge tests; no duplicate paid orders, false paid state or inconsistent totals; clear customer/merchant states.

### M3 — Delivery options (P1)
**Current:** Settings support enabled/disabled, flat fee, free shipping, merchant quote and threshold. Advanced courier/regional features not established.
**Target:** Courier options, PAXI/Pudo points/lockers, province/order-size rates, tracking, scheduled/same-day and international shipping.
**Deliver:** Zones/rates and collection; provider integrations only with available APIs/credentials; labels/tracking and realistic estimates.
**Acceptance:** Checkout shows valid options; fee calculation is deterministic and order retains method/tracking.

### M4 — Customer accounts and retention (P1)
**Target:** Customer email/Google sign-in, saved addresses, order history, coupons, wishlist and loyalty.
**Status:** Complete customer account experience not verified.
**Deliver:** Optional secure account, guest-to-account order association, addresses, order history, wishlist and coupon lifecycle. Loyalty/referrals can follow.
**Acceptance:** Customer sees only own orders, manages addresses, saves products and can test valid/invalid/expired coupons.

### M5 — Promotions and marketing automation (P1)
**Target:** Discount codes, Buy X Get Y, bundles, gifts, spend rewards, flash sales, loyalty/referrals, abandoned cart, win-back and review requests.
**Status:** Full campaign/rule engine not verified.
**Deliver:** Discount codes, scheduled sale windows and bundle rules first; then consent-aware abandoned-cart and post-order automation. Include merchant controls, unsubscribe and event logs.
**Acceptance:** Rules apply consistently in cart and server checkout; campaigns are scheduled, deduplicated, consent-aware and auditable.

### M6 — Reviews, digital products and bookings (P2)
**Target:** Moderated reviews, secure downloads, appointment slots/deposits/reminders.
**Status:** Not verified.
**Deliver separately:** Review moderation; entitlement-based downloads with expiring links; service availability, booking, deposit and reminder flow.
**Acceptance:** No unauthorized downloads or booking access; reviews moderated; conflicts and payment states handled.

### M7 — Analytics and merchant operations (P1)
**Current:** Analytics tracker and unified analytics migration exist; full merchant reporting and staff roles not verified.
**Deliver:** Sales/orders/product conversion/traffic reports with date ranges; staff invitations and role permissions; export as appropriate.
**Acceptance:** Metrics reconcile with order/payment records; staff access is enforced server-side.

### M8 — Template quality, discoverability and launch polish (P1)
**Current:** Large industry/theme catalogue, theme registry, SEO/discoverability and Google product-feed foundation exist. Editor exposes a catalogue, while the staging engine has three layout families. Verify renderer behavior before advertising every catalogue item as unique and complete.
**Deliver:** Audit selectable themes against published output; remove misleading duplicate/mock themes or implement differentiated layouts/sections; verify metadata, sitemap, canonical URLs, product feed, mobile performance, accessibility and domain/SSL workflow.
**Acceptance:** Every advertised theme renders distinctly with correct merchant content/navigation; SEO/feed validate; custom-domain/SSL flow tested.

## Feature checklist
| Capability | Assessment |
|---|---|
| Theme catalogue | Foundation; differentiation/coverage needs audit |
| Drag/drop visual Studio | Confirmed gap in inspected editor |
| Checkout and order creation | Foundation; acceptance needed |
| PayFast and EFT | Foundation; callback/lifecycle tests needed |
| Multiple providers / BNPL | Not verified |
| Shipping zones, courier, PAXI/Pudo, scheduled/international | Partial / not verified |
| Customer accounts, saved addresses, wishlist, loyalty | Not verified |
| Coupons, bundles, gifts, flash sales | Not verified |
| Abandoned cart, win-back, review campaigns | Not verified |
| Product reviews/moderation | Not verified |
| Digital downloads | Not verified |
| Bookings, deposits, reminders | Not verified |
| Analytics | Foundation; merchant reporting needs validation |
| Order tracking/customer lifecycle emails | Partial; acceptance needed |
| Staff accounts/permissions | Not verified |
| SEO and product feeds | Foundation; end-to-end validation needed |

## Recommended sequence
1. M0 reliability gate and evidence.
2. M1 real Studio/page editing.
3. M2 checkout/payment/order lifecycle.
4. M3 delivery.
5. M4 customer accounts.
6. M5 promotions/automation.
7. M7 analytics/staff operations.
8. M6 vertical features.
9. M8 template differentiation and launch quality.

**“Not verified” is not “absent.”** Search, implement if needed and acceptance-test before declaring complete.
