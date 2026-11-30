# Ekhaya Technologies ecosystem integration

Status: architecture proposal; no production integrations or authentication changes have been made.

## Goal

Provide one Ekhaya Technologies account portal and control centre for Ekhaya Hub and Ekhaya Price Checker while preserving each product's independent application, database, security policies, release process and product-specific workflows.

## Current systems confirmed

- Ekhaya Hub: repository `Luxolog/Ekhaya-ecommerce-`; Next.js 15 App Router, TypeScript, Supabase Auth/Postgres/Storage/RLS. Its README explicitly requires a dedicated Supabase project/database.
- Ekhaya Price Checker: repository `Luxolog/ekhaya-commerce-platform`; Next.js 15, React 19 and a separate Supabase-backed application with server-side integration settings. Its README describes product search, barcode/photo identification, marketplace search and profitability estimates.
- Both products are under Ekhaya Technologies. They must not share service-role credentials or directly read/write each other's tables.

## Target experience

1. **Ekhaya Technologies Portal** (proposed separate application, e.g. `portal.ekhayatech.co.za`): account home, product launcher, central administration, account linking, support and a consolidated subscription overview.
2. **Ekhaya Hub workspace**: merchants continue managing stores, products, inventory, orders, customers, invoices, domains and merchant payment-provider settings in Hub.
3. **Price Checker workspace**: subscribers continue using product search, barcode/photo identification, search history, credits/quotas and marketplace intelligence in Price Checker.

A person may have access to either product or both. Product access is entitlement-based; do not assume that a Portal account automatically grants a paid product subscription.

## Integration principles

- Keep the two product databases separate. No cross-project foreign keys and no browser-side cross-database access.
- Do not copy customer, order, search, payment or credential records into a central database merely to create a combined dashboard.
- Use a central identity/account registry to map one portal identity to product-specific user IDs. Until a supported identity federation flow is implemented and tested, preserve the existing product sign-in flows and describe the portal as account linking rather than promising single sign-on.
- Account linking must require proof of control of both identities (or an explicit verified migration flow); matching email addresses alone is not sufficient to merge accounts.
- Use short-lived, audience-restricted signed tokens or server-to-server authentication for portal-to-product APIs. Verify issuer, audience, expiry, signature and product scope on every request.
- Product APIs return only the minimum fields needed by the portal. No service-role key, provider secret, or admin credential may reach the browser.
- Product-side authorization remains authoritative. A central admin role does not silently bypass product-side safeguards.
- Log privileged actions with actor, target, product, action, timestamp and outcome. Support suspend/reactivate actions only through explicit, audited product APIs.

## Central portal data model (proposed)

- `portal_profiles`: central user identity and display preferences; keyed by the central auth subject.
- `product_accounts`: central subject, product key (`hub` or `price_checker`), product user ID, link status, verified_at and created_at. Unique on (product_key, product_user_id) and (central_subject, product_key).
- `product_entitlements`: central subject, product key, entitlement code, status, effective period and source reference. Product subscriptions remain authoritative in each product until a deliberate billing migration.
- `admin_roles`: central subject, role and scope. Require server-side checks and least privilege.
- `admin_audit_events`: append-only record of privileged actions; redact secrets and personal data not needed for audit.

These are conceptual names, not migrations. Confirm each product's existing auth and subscription schema before creating tables.

## Product API contracts (proposed)

Each product should expose a small authenticated server-side API:
- `GET /api/platform/summary`: aggregate counts and current user's product access; no raw customer records.
- `GET /api/platform/account`: product account status and safe profile fields for the linked user.
- `GET /api/platform/subscription`: plan, status, renewal/period dates and usage summary, where available.
- Admin-only endpoints for merchant/subscriber listing and account status changes, protected by product-specific admin authorization and audit logging.

The exact routes may differ to fit each existing app. Never add a generic endpoint that accepts arbitrary table names or SQL.

## Subscription and money boundaries

- Ekhaya Technologies product subscriptions (Hub and Price Checker) are separate from merchants' own payments from their shoppers.
- A consolidated portal may display both product subscription records, but it must not imply that merchant storefront sales are Ekhaya Technologies revenue.
- Paystack work in Hub is currently a one-off 30-day payment flow, not automatic recurring billing. Do not describe it as recurring until renewals and recovery are implemented and tested.
- Do not migrate billing providers or combine payment ledgers in this integration phase.

## Delivery phases

1. Inventory both apps' auth, roles, profile, subscription and usage schemas; document the exact APIs and environment boundaries.
2. Create the central portal shell and account registry with product launcher. Keep existing product login until secure identity linking is ready.
3. Implement and test account linking, session exchange/SSO and unlink/recovery flows.
4. Add read-only product summary APIs and a unified admin overview.
5. Add scoped admin operations with per-product authorization, audit logs and support workflows.
6. Add the Hub merchant workspace and Price Checker subscriber workspace navigation, preserving each product's native workflows.
7. Consider consolidated billing only after both product billing lifecycles are verified.

## Non-goals for this phase

- No database consolidation.
- No automatic account merging by email.
- No production secrets, payment keys or service-role keys in the portal/browser.
- No Paystack sandbox testing or email configuration.
- No production deployment, DNS changes, or PR merges.

## Acceptance criteria

- A user can link Hub and Price Checker identities only after proving control of both.
- A user with only one product sees only that product and cannot enumerate the other product's users.
- Central admin can view product-level summaries without unrestricted database access.
- Every privileged action is authorized server-side by the relevant product and recorded in an audit trail.
- Hub merchant payment transactions and product subscription billing remain distinct.
- Existing product logins and workflows continue to work throughout rollout.
