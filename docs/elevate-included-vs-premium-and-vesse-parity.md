# Ekhaya Digital + Elevate: Included Basics, Premium Modules & Vesse Competitive Plan

Date: 2026-12-21
Repository: Luxolog/Ekhaya-ecommerce-
Branch: feature/merchant-commerce-parity-20261221

## Product principle

Ekhaya Digital merchants receive useful, real Basic Elevate capabilities as part of their Ekhaya store subscription. Do not make merchants separately buy Elevate just to access the basic visibility, conversion, growth, or insights tools attached to their Ekhaya store.

Independent businesses and websites (including WooCommerce, Shopify, WordPress and custom sites) buy Elevate separately. Full Elevate modules are paid products and do not require an Ekhaya store.

## Entitlement model

### Included for every Ekhaya Digital merchant
- **Discover Basic:** store SEO/metadata checklist, public storefront page readiness checks, missing title/description/heading/alt-text alerts, simple visibility tasks.
- **Convert Basic:** store funnel summary (product views, cart activity, checkout/order counts where tracked), basic friction checklist, simple improvement tips.
- **Grow Basic:** lightweight promotion ideas, campaign starter copy, product/seasonal content prompts and a simple marketing action list.
- **Insights Basic:** merchant dashboard summary of orders, revenue, top products and recent trend comparisons based on actual store data.
- Basic tools must disclose data coverage and must not invent Google ranking, traffic, sales, competitor or campaign results.

### Premium standalone Elevate modules
Each module is R49/month; full Discover + Convert + Grow + Insights suite is R199/month.

- **Discover Premium:** multi-page and recurring site audits; deeper technical/on-page SEO; Google Business Profile readiness/workflows; search intent and keyword research; competitor visibility comparisons; local and content visibility tracking; actionable prioritized reports.
- **Convert Premium:** cross-site/store conversion diagnostics; landing-page and lead-flow analysis; quote/proposal workflows; forms/lead capture; deeper customer journey and checkout diagnostics; experiment/test planning and measurable conversion reporting.
- **Grow Premium:** content calendar; campaign planning and assisted content production; channel-specific promotion plans; customer segmentation and campaign workflows; campaign outcome tracking; reusable marketing assets and scheduled tasks where integrations exist.
- **Insights Premium:** consolidated multi-channel/business reporting; advanced product/customer/campaign performance; configurable KPI reports; trend and cohort analysis; forecasts only when supported by adequate data and clearly labeled as estimates; exportable reports.
- Full-suite plan combines all four premium modules in one subscription for R199/month.

## Ekhaya merchant upgrade experience
- Show Basic Discover, Convert, Grow and Insights as included and usable—not locked or merely demo cards.
- Clearly label premium capabilities as optional Elevate upgrades.
- Allow merchant to subscribe to one module for R49/month or full suite for R199/month.
- Keep Ekhaya Digital subscription and Elevate subscription separate in billing and entitlement records.
- Never automatically unlock premium Elevate when a merchant buys an Ekhaya store plan.
- Never require an Ekhaya store plan to purchase Elevate independently.

## Vesse benchmark — feature parity checklist

Vesse public pages currently advertise:
- Free and paid storefront templates, drag-and-drop Studio, starter designs and custom domains.
- Payments via Vesse Pay or own PayFast, Yoco, Ozow, Paystack and iKhokha; EFT/PayShap approval and Payflex on paid tiers.
- Courier, PAXI, Pudo, collection, regional/order-size pricing, tracking and delivery notifications.
- Discounts, sale pricing, Buy X Get Y, volume pricing, bundles, gifts, spend-more rewards and flash sales.
- Email campaigns, win-back and review-request campaigns, sales analytics.
- Customer accounts, saved addresses, order history, coupons, wishlists, loyalty, referrals and birthday rewards.
- Abandoned-cart emails.
- Bookings, deposits, reminders and secure digital downloads.
- Staff accounts, multi-store management and agency/setup partner workflow.

Ekhaya's target is to meet or exceed these capabilities with transparent plan limits, native merchant workflows, safer tenant isolation and server-side pricing/entitlements, plus Elevate visibility and growth intelligence integrated into every store.

## Ekhaya Digital plans — confirmed limits
- Free: R0, 5 products
- Starter: R89/month, 30 products
- Growth: R149/month, 70 products
- Business: R199/month, 250 products

Elevate module subscriptions are additional and independent. Plan rows in Supabase must be reconciled with the confirmed limits before release.

## Build order
1. Reconcile database plan rows, server-side entitlement helpers, and feature gate tests.
2. Studio/template lifecycle: gallery, responsive preview, safe section editor, save draft, publish, rollback.
3. Checkout fulfilment: courier/PAXI/Pudo/collection selection, server-calculated rates, persisted order choices, tracking lifecycle; label live provider integrations unavailable until credentials and sandbox tests exist.
4. Promotion engine: coupons, sale pricing, bundles, Buy X Get Y, spend rewards; server-side validation and order price snapshots.
5. Basic Elevate widgets for Ekhaya stores, backed by real storefront/store event data and clear coverage labels.
6. Analytics/event foundation, campaign builder, consent/unsubscribe and email provider acceptance.
7. Customer accounts, loyalty ledger and abandoned-cart recovery with consent, tenant isolation and suppression.
8. Bookings and secure digital products with booking capacity, signed downloads and entitlement/refund rules.
9. Premium Elevate module activation, billing, data connectors and independent website onboarding.

## Acceptance gates
- Build/typecheck/CI pass on each feature slice.
- API/server actions enforce tenant ownership and plan/module entitlements; UI-only gates are insufficient.
- Cart, discounts, delivery and final totals are calculated server-side.
- Cross-merchant access tests cover data and storage.
- Email/payment/provider features remain sandboxed or marked not connected until credentials and verified acceptance exist.
- No existing merchant store/data/routes are overwritten.
- No merge or production deployment without explicit owner approval. Ekhaya Digital deployment target is Render only; do not deploy to Vercel.
