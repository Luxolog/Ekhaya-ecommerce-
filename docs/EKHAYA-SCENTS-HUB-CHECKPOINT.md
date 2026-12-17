# Ekhaya Scents in Ekhaya Hub — Execution Checkpoint

Branch: `feat/ekhaya-scents-merchant-parity-audit`

## Corrected code issue
The `scents` entry had been inserted into `src/lib/store-themes.ts` but the following `driving` theme object was missing its opening brace. This broke the theme array syntax. Corrected in commit `5a94bf1b60f3e32c00253f68de994058f5ade0fe`.

## Existing shared Hub checkout
The public store already uses the shared Hub storefront cart and checkout:
- browser cart stored by store slug
- server RPC `place_storefront_order` creates order from submitted product IDs and quantities
- PayFast start endpoint attempts to initiate online payment
- payment status endpoint checks returned payment reference

This is shared commerce behavior, not Scents-specific. It must be tested end-to-end in a non-production merchant store before accepting it for Scents.

## Source store feature parity
Source storefront `Luxolog/ekhaya-scents-store` includes:
- category filters: all, Origin (men/women), home fragrance, car fragrance
- search across product name, tagline, and category
- fragrance detail overlay with meaning, description, top/heart/base notes
- cart quantity updates and persisted cart
- Origin duo promotion: every two signature perfumes at R430 (remaining single perfume at R249)
- configurable delivery choice, source currently defaults R75 in cart
- reseller pricing calculator/local reseller flag and application endpoint
- loyalty/rewards calculator and newsletter capture interface
- policy, reseller, loyalty, SEO and social/brand pages/assets

Important source discrepancies to resolve before product import:
- `products.json` lists 10 catalogue items: six Origin perfumes at R285, car perfume R65, 150ml reed diffuser R299, 250ml linen spray R149, and a 2-perfume + car bundle R512.50.
- `app.js` storefront uses sale prices: Origin perfumes R249, reed diffuser R299, car perfume R50; includes two reed diffuser IDs and omits linen spray and bundle.
- The live cart promotion is 2 Origin perfumes at R430; the bundle product JSON price is a separate product offer and must not be conflated with this promotion.
- Source checkout currently warns that the secure PayFast endpoint still needs connecting; its configured endpoint points to the dev domain.
- Reseller and loyalty UI are client-side prototypes/calculators, not complete server-backed account, commission, payout or rewards systems.

## Safe next implementation gates
1. Fix and build-check the theme registry before further code additions.
2. Confirm Hub store schema supports Scents catalogue categories/collections and enough published products.
3. Implement brand-scoped category/search and fragrance-note presentation using shared storefront code; do not fork the cart or checkout.
4. Reconcile and approve catalogue prices/products before importing any merchant data.
5. Implement and test the Origin duo promotion server-side in order pricing/checkout; client display alone is not sufficient.
6. Test PayFast, order persistence, customer/order notification, shipping, mobile layouts and policies on an isolated test merchant.
7. Reseller/loyalty/newsletter are follow-up parity items until a secure store-scoped backend is implemented.

## Not done / not claimed
- No merchant store record or catalogue imported.
- No payment credentials added.
- No production merge, preview deployment, domain cutover or live-data write.
- No local install, TypeScript build, browser test or PayFast sandbox end-to-end test was run through this execution.
