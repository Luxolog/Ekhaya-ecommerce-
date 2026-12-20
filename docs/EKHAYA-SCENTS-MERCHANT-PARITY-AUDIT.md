# Ekhaya Scents Merchant Store — Feature Parity Audit

**Target:** Ekhaya Hub repository `Luxolog/Ekhaya-ecommerce-`  
**Source storefront:** `Luxolog/ekhaya-scents-store`  
**Status:** Audit baseline; no live store/database writes, merge, deployment, domain changes, or production checkout changes performed.  
**Branch:** `feat/ekhaya-scents-merchant-parity-audit`

## Purpose and guardrails

Rebuild Ekhaya Scents as a Hub merchant storefront while retaining the brand's distinctive presentation and existing customer/reseller/rewards journeys. Use Hub's shared catalogue, cart, checkout, orders, payment, notifications, and merchant dashboard wherever they already exist; implement gaps as store-scoped capabilities rather than a separate commerce engine. Ekhaya Scents remains its own separate legal entity and is not a trading identity of Ekhaya Technologies.

Preserve the existing dedicated Ekhaya Scents site until the Hub merchant storefront has passed acceptance tests. No production deployment, merge, domain/DNS cutover, or live merchant/customer data changes without explicit `APPROVE`.

## Source storefront inventory

Inspected source repository README, product data, storefront entry page and app logic, checkout configuration, reseller prototype and rewards page.

| Capability | Source behavior / status | Hub parity assessment | Required work / acceptance |
|---|---|---|---|
| Premium Ekhaya Scents / Origin identity | Gold/black premium visual system, “The Scent of Origin”, brand logo and campaign images | Hub has themes, store branding and a generic public storefront; exact Scents look is not established | Add store-scoped Scents brand preset/sections, logo and campaign asset mapping. Confirm desktop/mobile visual match against source |
| Signature perfume collection | Six scents: Isibindi, Umoya, Amandla, Ulonwabo, Ubulumko, Ubunono; scent meaning, description and notes in source JS | Hub product model supports catalogue but scent-specific detail structure not yet verified | Map existing descriptions/top-heart-base notes into supported product details or a store-scoped product detail extension; verify all six display accurately |
| Home/car catalogue | Reed diffuser 150ml, car perfume, linen spray 250ml; source app has two reed diffuser entries, one car product; products.json contains car, diffuser, linen | Generic catalogue supports products; source files conflict on product count/IDs/prices | Reconcile from source product data and merchant-approved final catalogue before import; do not silently duplicate or overwrite prices. Validate product images and variants |
| Product categories and search | For Him, For Her, Home, Car, Origin and Bundles; filtering and text search | Hub collections/category features exist; public filter/search behavior needs testing | Store-specific category mapping and storefront filters; acceptance: category and search filter correctly on mobile/desktop |
| Scent discovery detail | Modal with description, meaning, top/heart/base notes | Generic product cards/detail flow | Add or map fragrance detail presentation; ensure keyboard close, mobile readability and add-to-cart works |
| Cart and persistence | Browser-persisted cart, quantities, shipping choice, cart total | Hub shared cart/order path exists | Use Hub persistent cart only; test reload, quantity changes, empty cart, correct Scents item pricing and no cross-tenant cart leakage |
| Duo promotion | Source app calculates two Origin fragrances for R430; reseller pricing changes normal promotion | Hub discount/promotion capability not confirmed | Implement/test store-scoped bundle/automatic promo in Hub pricing engine; test odd/even perfume counts, mixed scents, non-perfume items and reseller exclusions |
| Delivery / shipping | Source currently defaults to R75, selectable delivery values are embedded in HTML; collection option not confirmed | Hub checkout shipping/collection handling exists but Scents rules need mapping | Confirm approved Scents delivery and collection rates; configure merchant rules and test subtotal/shipping/total, customer address and fulfilment |
| PayFast checkout | Source calls a PHP server endpoint; endpoint is configured to dev Ekhaya Scents domain. Credentials must remain server-side | Hub has merchant-scoped PayFast credential vault, checkout start and ITN routes | Configure only in test environment with merchant-owned sandbox credentials; test payment start, signed ITN, paid/failed/cancelled/pending states, idempotency and order status. Never copy secrets or reuse source endpoint |
| Customer/order backend | Source static storefront README says real order database/backend is planned; current checkout integration points to PHP endpoint | Hub has orders/customer/merchant order management | Validate customer records, order details, merchant dashboard fulfillment, email/status transitions and tenant isolation end-to-end |
| Newsletter | Source UI has newsletter capture interface; production backend is not documented as live | Hub notification/customer tools may not include consented newsletter capture | Audit current form and implement store-scoped consented subscription capture only if required; test privacy consent, unsubscribe and failure states |
| Reseller pricing | Source app uses local browser reseller flag; tiered quantity pricing, not secure account authorization | Hub merchant/customer accounts and pricing model; reseller module not confirmed | Port as authenticated, merchant-approved reseller tier/account and server-calculated pricing; never trust localStorage/browser flags. Test quantity thresholds and checkout/order price persistence |
| Reseller applications | Source has application page/API/schema; front-end prototype explicitly warns dashboard/sales attribution/payout are demo-only | Hub admin/merchant workflows exist; reseller-specific lifecycle not verified | Reuse source application/consent requirements; build secure store-scoped application approval if in scope. Do not claim live commission tracking/payout until order-linked backend and reversals exist |
| Referral / commission / EFT | Source reseller dashboard is explicitly browser-only demo; sample commission and R50 referral reward are proposed | Not verified as Hub production capability | Mark as prototype unless server-side attribution, commission ledger, refund reversal, payout reconciliation and admin audit are implemented and tested |
| Loyalty rewards | Source calculator previews 3% for first four eligible purchases, 5% from fifth, free delivery at 11th then every third, R100 minimum redemption, perfume-only credit, website orders only; explicitly calculator preview, no accounts/order validation | Hub customer/order capabilities exist; loyalty ledger/redemption not verified | Port rules only after confirming business approval; implement server-side ledger, paid/refunded order qualification, redemption limits and checkout validation. Keep calculator labelled preview until operational |
| Policy / content pages | Privacy, returns/refund, shipping and terms pages linked in source | Hub page/content support needs verification | Bring content over with store-owned content/links and legal review; verify all footer links work |
| SEO / metadata / social | Source has title, description, icon, brand images | Hub SEO/meta customisation not verified | Store-scoped title, description, canonical URL, social image and favicon; verify published custom-domain and Hub subdomain behavior |
| Analytics / campaign events | Source schema includes campaigns and campaign_events | Hub analytics exists; source campaign tracking not mapped | Map only relevant analytics to Hub store analytics; preserve event privacy and tenant ownership |
| Accessibility / responsive | Responsive storefront; product card click and add-to-cart; modals | Hub storefront responsive baseline | Keyboard navigation, accessible labels/focus, mobile layout, image alt text and checkout validation tests |

## Known source inconsistencies / decisions required before catalogue migration

- `products.json` lists 10 products (6 fragrances + car perfume + reed diffuser + linen spray + bundle); `app.js` lists 9 product entries, including two reed diffuser IDs and no linen spray or bundle in the rendered array.
- `products.json` shows fragrance R285, car R65, reed diffuser R299, linen R149 and bundle R512.50. The app uses regular/sale prices for perfumes R285/R249, reed diffuser R349/R299, car R65/R50 and a cart duo offer R430 for two Origin perfumes. Treat these as conflicting source snapshots, not confirmed current prices.
- Source checkout endpoint points to `dev.ekhayascents.co.za`; no credentials or live payment validation were inspected. Do not use this endpoint as the Hub checkout.
- Reseller and rewards pages explicitly identify their dashboard, tracking, payouts, and account/order qualification as prototype/calculator-only.

## Hub baseline and implementation direction

- Hub public storefront currently loads store, products, collections and images by store ID, applies a theme, and renders shared product cards.
- Hub has shared merchant PayFast checkout and payment transaction/ITN handling. This should be reused; no separate Scents payment implementation.
- Hub product display currently has generic sections/collections and a generic product grid. A Scents brand preset and product-specific fragrance details are needed to retain source design and discovery features.
- Keep Scents configuration and assets tenant/store scoped. Avoid changes that alter other merchant storefronts.
- Confirm Hub product limit/entitlement rules before loading catalogue; Scents needs at least 10 distinct source entries if bundle is a product, with final inventory count pending source reconciliation.

## Acceptance gates (before any production cutover)

1. Catalogue and pricing source-of-truth signed off; no duplicate IDs, missing linen/bundle entries or wrong image mapping.
2. Visual parity: Scents logo, gold/black brand, homepage campaign/Origin story, category navigation and responsive layout.
3. Product parity: all scents, scent notes, categories, search/filter, bundle/offer and cart.
4. Checkout: delivery/collection rules, valid totals, customer privacy acknowledgement, sandbox PayFast start/callback, idempotent order payment state.
5. Merchant ops: Scents owner can see/manage only Scents orders, update fulfillment, and view accurate analytics.
6. Reseller/rewards: clearly labelled prototype unless server-backed authentication, order attribution, commissions, refund reversal, loyalty ledger and redemption are implemented.
7. Tenant/security: RLS and server-side authorization; no customer/payment/SMTP secrets in public settings; test Scents and another merchant cannot read or mutate each other's records.
8. Content: privacy, returns, shipping, terms, newsletter consent, SEO/social metadata and all links reviewed.
9. Automated checks plus authenticated browser/mobile end-to-end tests pass in isolated test data.
10. Production migration/domain cutover remains blocked until user explicitly approves.

## Immediate next implementation sequence

1. Resolve Hub product schema, merchant settings/branding, public product detail, checkout shipping, order dashboard and test coverage.
2. Build isolated Scents merchant brand preset and product detail extension using shared Hub storefront.
3. Add Scents catalogue seed/import mapping with an explicit price reconciliation gate; no production data writes.
4. Implement missing bundle/promotion logic through shared server-side pricing, then test.
5. Create parity tests and sandbox end-to-end acceptance checklist; report prototype-only reseller/rewards separately.
