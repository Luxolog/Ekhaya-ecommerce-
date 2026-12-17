# Ekhaya Scents — Hub Merchant Integration Execution

**Target repo:** Luxolog/Ekhaya-ecommerce-
**Execution branch:** feat/ekhaya-scents-hub-merchant-integration
**Audit baseline:** feat/ekhaya-scents-merchant-parity-audit
**Source store:** Luxolog/ekhaya-scents-store, branch ekhaya-platform-v2
**Status:** Integration implementation in progress. This checkpoint is not a launch/acceptance claim.

## Verified repository state

- Hub default branch is `main`; source is a Next.js/TypeScript Hub app using Supabase and shared store/product/order flows.
- Existing audit branch is 38 commits ahead of main and adds Scents documentation, a Scents theme, storefront search/category presentation, a fragrance-profile product form extension/migration, a preview route, and shared shipping/order-total SQL. It does not yet create a live Ekhaya Scents merchant/store record or import its catalogue.
- The source V2 storefront is a static HTML/CSS/JS site with a browser-local cart and reseller flag, source-side PayFast PHP endpoints, brand pages and calculators. Those client-only/source-site mechanics must not be carried over as trusted Hub commerce logic.
- Hub's public merchant page already loads published store products and collections, and Scents theme-specific search/categories are present on the audit branch.
- Hub product form already saves fragrance profile fields in product metadata; the branch adds the form UI and database migration. Use this existing model rather than creating a second product schema.
- Scents source data contains mismatches: products.js/app.js lists six Origin scents, two duplicate diffuser entries and car perfume; other product data includes linen spray/bundle; product prices and promotional/reseller pricing disagree across source files. Catalogue activation must wait for approved product/price mapping.

## Integration principles

1. Ekhaya Scents must be a Hub merchant/store record, not an external redirect or separate commerce engine.
2. Preserve Scents/Origin content, brand assets, scent meanings and note profiles, product discovery, policy/story/rewards/reseller pages and responsive visual identity. Rebuild each journey with Hub routes and services.
3. Use Hub product catalogue, customer identity, cart, order, merchant fulfilment, payment, notification and owner-dashboard infrastructure. Never copy source localStorage reseller status or create a parallel cart/order/payment backend.
4. Expose store branding, hero/content, collections/categories, product media, scent profile, price/stock, delivery/collection, promotions, customer-facing policies, SEO and store publishing from Hub merchant/admin configuration.
5. Scents remains a separate CIPC legal entity, never described as Ekhaya Technologies' trading name.
6. Invoice-based top-tier access should be represented as an approved owner/admin entitlement, not a fake recurring payment or an unverified subscription bypass.
7. No production store/catalogue/customer changes, payment credentials, domain/DNS changes, merge or deployment without explicit APPROVE.

## Acceptance gates

- [ ] Merchant/store configuration and owner-account access/entitlement exist in Hub data model and UI.
- [ ] Theme and brand assets/config can be edited from Hub, without hard-coded Scents content in shared storefront components.
- [ ] Approved Scents catalogue mapping is loaded as a merchant-owned draft; no conflicting legacy price silently chosen.
- [ ] Product fragrance meaning/description/top/heart/base notes render in product detail.
- [ ] Search and category/collection filters operate on full merchant catalogue without arbitrary truncation.
- [ ] Origin duo promotion is server-calculated and reflected consistently in cart, order totals and merchant order view.
- [ ] Reseller access and tier pricing are authenticated, server-side and auditable; browser flags are not trusted.
- [ ] Loyalty/rewards are clearly marked preview until a server-side ledger and checkout validation exist.
- [ ] Shared Hub cart/checkout/payment/order/email/fulfilment flows pass isolated test-store acceptance.
- [ ] Store policy, SEO, contact/story/reviews and campaign content are migrated or explicit gaps recorded.
- [ ] Merchant dashboard and platform owner dashboard expose the Scents store with correct permissions.
- [ ] CI/build/typecheck and acceptance tests pass; no production deployment performed.

## Current blockers / next implementation order

1. Inspect Hub store schema, owner/admin authorization and store settings UI to determine the least invasive merchant entitlement/config extension.
2. Add store-scoped brand configuration and owner-managed Scents merchant record creation/setup flow.
3. Add full Scents content and theme configuration to the existing public storefront.
4. Implement server-side Scents promotions and authenticated reseller pricing using shared Hub checkout/order services.
5. Port policy/content/rewards/newsletter journeys with secure backing or label non-operational prototypes.
6. Import only owner-approved catalogue/price/SKU data as draft, then test on isolated merchant store.
7. Run CI and end-to-end acceptance; report exact unresolved issues before requesting production approval.

## Execution updates — 17 Dec 2026\n\n- Added migration `20261217170000_add_invoice_based_store_entitlements.sql`: store-level invoice entitlement states, approved entitlement lookup for authenticated store owners, and a platform-admin-only grant/revoke RPC with audit reference/note/grant metadata. Admin check uses `IS DISTINCT FROM` to fail closed when role is null.\n- Updated the store theme API so approved invoice-entitled stores can save premium themes and advanced visual settings without a recurring subscription. Normal merchants still require their subscription plan and theme permissions. This supports invoice-based flagship setup without making a client-side bypass.\n- Commits: migration `e0c55a970688b02e6a26c1d209600e143aff8590`; theme API `691e4180b3677974dabf71001327367abb4a85f6`; fail-closed SQL fix committed afterward.\n- No migration was applied to any live Supabase project. No store entitlement was granted.\n\n## Work not yet completed

No live merchant/store creation, product import, payment credential setup, domain cutover, production merge or deployment. No local npm build or browser end-to-end test has been run through this GitHub connector execution.


## Execution updates — storefront content editor

- Added authenticated owner/platform-admin API routes to read and save merchant storefront content under the existing `stores.settings.storefront.content` JSON settings.
- Added merchant dashboard editor for tagline, homepage headline/subtitle, announcement text, about heading/story, public email and phone; inputs are length-limited and public email is validated.
- Added a Store Workspace link to the editor. This is generic merchant functionality intended to support Scents and other Hub stores without embedding Scents brand copy in shared theme code.
- Commits: content API `c5b7d2d289c7d362097f5f180cef6b6b98e56c89`; editor page `aae2eda778757b7a9670a83fb1fa956a0d0293b4`; workspace link `e3161fbf42de63d540276042695b03e9f7a6bd7c`.
- Important: this execution has added the configuration editor and persistence, but the public storefront components are not yet consuming these fields. Do not treat the content controls as end-to-end complete until the storefront rendering is connected and tested.
- No CI/build/typecheck or browser acceptance test has been run through the GitHub connector. No production deployment, merge, live store creation, domain change, or catalogue activation.


## Execution updates — public storefront content rendering

- Added a bounded, typed public settings reader for merchant content from `stores.settings.storefront.content`.
- The shared public storefront now renders merchant tagline, hero headline and subtitle, announcement strip, about-story section, and contact email/phone in its footer when configured. Blank fields fall back to existing theme/store defaults or remain hidden.
- These settings are generic and store-scoped; the Scents theme itself does not hard-code Ekhaya Scents brand content. Merchants configure their own copy in the dashboard.
- Commits: public settings reader `77f04797aed66d8845f277276cbd6a962c084b77`; hero/footer rendering `7cea69d97d94f93141de37ff5eea95aa68788847`; homepage announcement/about rendering `78d430818fcdfff90013f00db898b744e2cf8624`.
- End-to-end flow is now code-connected: dashboard editor → owner/admin API → store settings JSON → public storefront rendering. Still requires build, typecheck and browser verification, which have not been run through this connector.
- Announcement/about copy is rendered as plain React text (not HTML). No production deployment, merge, live store creation, or catalogue activation.


## Execution update — promotion/reseller pricing gate

- Reviewed the current checkout client, PayFast start route, authoritative order RPC and Scents source pricing/parity audit.
- Confirmed Hub order placement calculates product prices from locked database rows; PayFast uses the saved order `grand_total`. This is the correct authoritative flow to extend; browser cart totals cannot establish promotion or reseller eligibility.
- Confirmed Scents source offer (R430 per eligible pair / R249 odd remaining perfume) and product/pricing snapshots conflict. Kept all Scents promotion rules inactive and no catalogue/pricing data imported.
- Added `docs/EKHAYA-SCENTS-PROMOTION-RESELLER-IMPLEMENTATION.md` with secure implementation contract, checkout/order acceptance matrix, and next code sequence. Commit: `a9b77cb0df7f949bd5a7dcfecaa83fb4863bf1ae`.
- No active promotion engine or reseller entitlement was claimed as complete. Next coding task is store-scoped promotion rule storage/owner API, followed by server-side evaluation inside the authoritative order RPC. Reseller implementation remains gated on a verified merchant-approved account/identity lifecycle.
- No live migration, catalogue import, payment setup, merge, production deployment or domain change.


## Execution update — fragrance/search correctness pass

- Found Scents storefront discovery was fetching only the first 100 products, 50 collections and 500 product images, then filtering the limited product slice in application code. This could silently hide later products from category/search results as catalogue grows.
- Removed the Scents-specific read caps and made public storefront queries consistent across themes: search/category filtering now receives the complete merchant query result instead of an arbitrarily truncated Scents slice. Commit `10c9dfb32167049c34670b6b9f8247e36839c383`.
- Corrected generated TypeScript storefront product projection so `fragrance_profile` can be `Json | null`, matching SQL JSON extraction behavior for products with no profile. Commit `b9d3aabc54db3d28112c4f90c42896318ac5f14a`.
- Existing merchant editor persists `metadata.fragrance_profile` on create and update; public product page reads the profile from the storefront view and renders meaning/description/top/heart/base notes. This code path is present, but persistence/read/render still needs migration and browser acceptance verification.
- No build, typecheck or browser tests were run via the GitHub connector. No migration applied to live database, catalogue import, merge, production deployment, or domain change.
- Next priority remains validate/fix the full fragrance profile path in isolated test data, then implement the server-side promotion engine. Reseller pricing stays gated on secure reseller approval/account lifecycle.


## Execution update — fragrance view migration safety

- Reviewed the fragrance metadata write path (merchant product editor saves `metadata.fragrance_profile`) and public product detail (reads the `storefront_products.fragrance_profile` projection and renders only text fields).
- Hardened `20261217120000_add_product_fragrance_profile.sql`: it now fails closed if the expected public view is absent and checks whether the view definition already references the fragrance profile before attempting replacement. It preserves existing projected columns and appends the JSON profile; grant remains read-only storefront access. Commit `179e8cd4b6955ac4f8ef031217507066dfa57f4c`.
- This is a safety guard, not proof that the migration has been executed or validated against the canonical production view. The view definition must be compared with main migration history and tested in a disposable Supabase database before release.
- No build/typecheck/browser or database migration execution available through this GitHub-only pass. No production changes, merge, deployment, or catalogue import.


## Execution update — fragrance metadata preservation

- Found and fixed a merchant-editor data-loss edge case: saving a fragrance product as digital/service/booking (or switching away from physical) previously overwrote `metadata.fragrance_profile` with blank fragrance fields. The editor now only writes that profile while the product type is physical and preserves existing metadata for non-physical products. Commit `bbdcaca79eb4756c90c7c9070043aaa15fb3d94c`.
- This protects metadata across product-type changes. Still pending: build/typecheck and browser/database persistence tests; do not treat this as end-to-end acceptance until those pass.


## Execution update — storefront catalogue pagination

- Corrected the prior “uncapped query” assumption: Supabase/PostgREST can still apply a server row cap when `.limit()` is omitted. The public storefront now pages products, collections, and product images in stable 1,000-row batches using `.range()`, accumulating results before filtering/rendering. This prevents larger merchant catalogues from silently truncating at the server cap. Commits `7155cf478933df1a5fc7ecb8bf9b90f4eb678729` and `9742ed517875538471763bce5d051da64e375db8`.
- Scope remains the existing storefront catalogue/search correctness; no new architecture or Scents product import.
- Build, typecheck and browser validation still need to run in repository CI/runtime. No live DB changes, merge or deployment.
