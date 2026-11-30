# Ekhaya Technologies Portal — integration inventory

Status: discovery notes based on repository documentation and checked-in schema. This is not confirmation of live production data or a deployed integration.

## Ekhaya Hub — confirmed from the checked-in initial schema

The Hub schema defines:
- Identity/profile: `profiles` keyed to `auth.users`, with `platform_role` values `merchant`, `support`, and `admin`.
- Merchant workspace: `stores`, `store_members`, `store_domains`, `store_email_provisioning`.
- Commerce: `products`, `product_images`, `collections`, `collection_products`, `customers`, `orders`, `order_items`.
- Payments: `payment_provider_connections` and `payment_transactions`, scoped to a store.
- Hub product billing: `plans` and `store_subscriptions`; plan seed prices are R50, R100 and R199 per month.
- Operations: `store_usage_monthly`, `notification_queue`, and `audit_logs`.

The README describes merchants connecting their own payment gateway accounts and explicitly requires a dedicated Supabase project/database. Hub merchant payments must therefore remain separate from Ekhaya Technologies subscription revenue.

## Price Checker — known boundary, pending live schema verification

The Price Checker README confirms a separate Supabase-backed Next.js application, Supabase Edge Functions, Takealot as the only selectable marketplace, and product search / barcode / photo identification workflows. It also warns that these flows require authorised end-to-end acceptance testing before being described as production-verified.

The checked-in `docs/core-data-model.md` describes a first tenant-aware data model (stores, memberships, domains, categories, products, customers, orders and order items), but explicitly calls it a starting schema and says it is not yet the live app database. Do not treat this document as a verified inventory of the current production schema.

## Integration consequences

1. The central portal must not query either product database directly from the browser.
2. Hub's existing `profiles.platform_role` is a Hub role, not automatically a central-portal role.
3. The portal should initially show product launch tiles and connection status; it must not claim unified SSO or unified billing.
4. The next safe engineering task is to verify the Price Checker live auth/profile/subscription/usage schema and Hub's deployed schema against the checked-in migrations.
5. Only after that verification should each product receive a narrowly scoped, read-only server-side summary endpoint.

## Required verification before implementation

- Confirm production project references and deployed migration versions for both products.
- Identify the Price Checker user identity, admin role, plan/subscription and search-credit tables from its actual deployed schema.
- Confirm callback URLs and password recovery flows for both products.
- Confirm whether a dedicated central-portal repository and Supabase project have been provisioned.
- Do not copy customer, order, search, payment or provider-credential records into the portal.

## Initial portal scope

The first portal release should be an authenticated Ekhaya Technologies landing dashboard with:
- Product cards for Ekhaya Hub and Ekhaya Price Checker.
- Separate "Open workspace" links to each product.
- Account-linking status only after both products have a verified link flow.
- A central administrator-only systems overview, initially limited to safe aggregate health/status signals.
- No merchant or subscriber suspension, payment mutation, role editing or database administration in the first release.
