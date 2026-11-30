# Ekhaya Hub — Product Scope

## Product
A subscription-based, multi-tenant ecommerce platform for small businesses, with an initial South African market focus.

## Commercial model
The proposed monthly plan structure is:
- **Free — R0:** one store, up to 5 products, up to 3 images per product, basic themes, Ekhaya Hub subdomain, product catalogue and order enquiries.
- **Growth — R89:** one store, up to 30 products, up to 8 images per product, standard theme library, custom-domain entitlement and sales insights.
- **Business — R149:** one store, up to 100 products, up to 10 images per product, all themes, advanced theme customisation, customer accounts and enhanced analytics.
- **Scale — R199:** up to 3 stores, up to 500 products across the merchant account, up to 10 images per product, advanced analytics/marketing and up to 5 team members.

All quotas and entitlements must be database-driven and editable by an administrator. The public pricing page must stay aligned with the database entitlement matrix. Features must not be advertised as available until the corresponding implementation is complete.

A 14-day Business trial is the planned default for new merchants. At expiry, an unsubscribed merchant should move to Free without deleting their store or catalogue. The first 5 products remain editable; products above the Free allowance are retained but inactive/read-only until the merchant upgrades. Trial creation, expiry handling, downgrade enforcement and billing transitions must be implemented and tested before this trial is advertised as operational.

## Merchant-owned services
- Merchants register and own their own domains with their chosen registrar. The platform provides domain connection instructions and verification; it does not silently register domains on behalf of merchants.
- Merchants connect their own payment gateway accounts only when a supported provider is approved and the integration is live. Gateway credentials must be stored securely server-side, never exposed in client code, and isolated by tenant. Customer payments should settle directly to the merchant's gateway account.
- Until platform payment-provider approval and merchant checkout integration are complete, storefronts may be configured and published without gateway checkout; order enquiries can be used as the interim contact path where implemented.
- Professional email provisioning/forwarding must be integrated with a provider only after provider, cost and mailbox capability are confirmed. Never promise an actual mailbox before provisioning is implemented.
- WhatsApp is an optional channel subject to provider approval, template rules and per-message cost controls.

## Core platform modules
1. Public marketing site, pricing and registration.
2. Authentication, email verification and merchant onboarding.
3. Business profile, store creation, branding, store URL and publish controls.
4. Storefront themes and page builder.
5. Product catalogue: physical, digital and service/bookable products.
6. Cart, checkout, order management and customer accounts.
7. Merchant payment gateway settings and webhook processing.
8. Custom domain connection and verification.
9. Transactional email and configurable notification centre.
10. Subscription billing, plan entitlements, usage metering and upgrade/downgrade handling.
11. Merchant dashboard, analytics and team access.
12. Platform administration, merchant approvals, support tools, audit log and configurable plan limits.

## Security and tenancy
- Dedicated Supabase project and database for this platform; do not share production databases or secrets with other Ekhaya apps.
- Every tenant-owned row must include a tenant/store relationship and be protected by Supabase Row Level Security.
- Verify tenant ownership server-side for every privileged operation.
- Keep payment secrets server-side; encrypt sensitive provider credentials at rest.
- Verify webhook signatures and make payment/order webhook handlers idempotent.
- Maintain audit events for sensitive account, billing, payment and admin actions.
- Apply POPIA-aware data minimisation, retention and consent practices.

## MVP delivery sequence
1. Foundation: Next.js app, Supabase project wiring, schema and RLS.
2. Authentication and merchant onboarding.
3. Store setup and public storefront.
4. Products, cart, checkout and orders.
5. Merchant-owned payment gateway integration after provider approval.
6. Subscription enforcement, admin controls and pilot hardening.

The 14-day Business trial and all billing transitions are product requirements, not claims that the full billing workflow is already production-ready.

## Current implementation checkpoint
Implemented in the repository and dedicated Supabase project:
- Merchant registration, login, email confirmation callback and dashboard.
- Store creation with subscription quota checks.
- Product catalogue list, create and edit screens.
- Physical, digital, service and bookable product types.
- Product descriptions, category, SKU, barcode, pricing, reference cost and stock fields.
- Product image upload with per-plan image limits.
- Private digital product file uploads (up to 50 MB) with store-manager-only access.
- Database triggers enforce per-plan product, digital-product and image quotas.
- Product image records are constrained to the same store as their product.
- Product data and uploaded files are protected by tenant-aware RLS policies.

Not yet implemented:
- Subscription checkout and complete platform billing lifecycle.
- End-to-end payment processing and order fulfilment.
- Complete trial expiry/downgrade automation.
- All advertised advanced marketing, loyalty, referral and team workflows.

## Storefront theme system
- Theme studio route: `/dashboard/stores/[storeId]/design`.
- Eight themes: Minimal, Everyday Retail, Luxury, Fashion Boutique, Beauty & Lifestyle, Driving School, Insurance, and Household & Essentials.
- Free includes Minimal and Everyday Retail.
- Growth, Business and Scale include all eight themes; advanced theme customisation is available on Business and Scale.
- All plans can set a homepage headline and primary brand colour. Business and Scale can additionally customise page background and text colours.
- Theme selection and appearance are saved under the store's existing `settings.storefront` JSON object, keeping configuration isolated per store.
- Theme updates use the authenticated server-side Supabase client and store-manager RLS. The API validates theme IDs, plan entitlement, and colour values.
- Driving-school booking calendars/enrolment workflows and insurance quote/lead-management workflows are separate industry modules and must be implemented before those business actions are advertised as fully online.

## Customer-facing storefront checkpoint
- Public store route: `/s/[slug]`, available only when the store is published.
- Product detail route: `/s/[slug]/products/[productSlug]`.
- Collection directory and collection detail routes are available under `/s/[slug]/collections`.
- Storefront theme settings render from dedicated store theme fields; the theme studio saves those fields.
- Product images are served from the public store-assets bucket.
- A store-specific browser shopping bag supports adding products, changing quantities and removing items.
- Checkout and payment processing are deliberately not enabled yet; cart prices and quantities must be revalidated server-side before any payment session is created.
- Public data is exposed through security-invoker views. Anonymous users have column-level access only to storefront-safe fields; merchant owner IDs, cost prices, SKU/barcode, stock counts and private digital asset paths remain inaccessible.
