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
- Ekhaya Digital is the multi-merchant platform; it owns and maintains provider integrations, while each merchant independently chooses from the platform's supported gateways and configures their own account in that merchant's dashboard. Credentials must be encrypted server-side and isolated by store/tenant; customer funds settle to the merchant's own gateway account. A provider may be shown as configurable only when its checkout initiation, return/webhook verification, amount validation, idempotent order settlement, failure/retry handling and sandbox acceptance tests are complete. Credential storage alone must never imply checkout is operational. Adding a provider must not require merchant-specific code or platform-wide credentials.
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

## Email delivery and merchant SMTP (required)

- Ekhaya Technologies platform/service notifications must continue using the organisation's existing, already-connected business email accounts and current mail provider configuration. Do not create replacement mailboxes, introduce new sender addresses, or change existing corporate notification recipients as part of Hub development.
- Platform-owned messages (account verification, platform security, subscription/billing notices, support and operational alerts) remain under Ekhaya Technologies' existing email configuration. Keep these messages distinct from store-specific merchant notifications.
- Each Hub merchant must be able to configure their own SMTP service for their own verified sending domain. Store settings must support SMTP host, port, encryption mode (TLS/STARTTLS), username, password/app password, sender name, sender email and reply-to address.
- SMTP credentials are secrets: never store them in the public `stores.settings` JSON, expose them to browser code, return them in settings reads, write them to logs, or include them in client-side errors. Store them in a dedicated tenant-scoped server-only credential store encrypted with an application-managed encryption key. Require the key to be configured before accepting SMTP credentials.
- Verify store ownership/authorised membership server-side for every read, write, test and send operation. Enforce tenant isolation and audit configuration changes. Mask saved secrets in the dashboard; allow replacement or removal, never retrieval of the existing password.
- Provide a test-connection / test-email flow and verify the sender domain's DNS authentication (SPF and DKIM; DMARC guidance) before enabling merchant-branded delivery. Show clear states such as Not configured, Verification required, Test failed and Active.
- Order/customer emails must use the merchant's SMTP only after that merchant configuration is verified and activated. Until then, keep notifications queued/retryable and clearly report that merchant email delivery is not configured; do not silently send merchant-branded messages through Ekhaya's corporate sender.
- Customer-facing messages must use the merchant's sender identity and the correct store domain where available. Platform-owned notices must never be sent using a merchant's SMTP.
- The notification queue must support idempotency, bounded retries, delivery status, failure reason safe for display, and timestamps. Never mark a message delivered merely because it was queued or accepted for processing.
- Do not advertise SMTP delivery as operational until the encrypted credential store, DNS verification, connection test, sending worker, retries and end-to-end delivery tests are implemented.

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
- Storefront cart and checkout UI plus PayFast payment-start and ITN confirmation handlers are present in the codebase. This is not yet evidence of successful live/sandbox payment completion: merchant-specific credentials, correct staging callback URL, provider validation, and an end-to-end test order must be verified before declaring payments pilot-ready.
- Order, payment and fulfilment flows require a controlled test order and database verification; never manually mark payment as paid from a browser.
- Platform subscription billing, trial expiry/downgrade automation, and merchant SMTP delivery remain documented gaps unless separately validated.
- Public data is exposed through security-invoker views. Anonymous users have column-level access only to storefront-safe fields; merchant owner IDs, cost prices, SKU/barcode, stock counts and private digital asset paths remain inaccessible.
