# Ekhaya Central Platform — Canonical Architecture Decision

**Status:** Architecture baseline established; implementation and production migration not authorised by this document.  
**Audit date:** 2026-12-16  
**Scope:** Ekhaya Hub, POS, Price Checker / Owner Portal, Elevate, Ekhaya K53, the six Hub industry experiences, and cross-product business/workspace integration.

## 1. Governing decision

Ekhaya Central is one connected product ecosystem, not one merged database and not a collection of isolated applications.

Preserve each existing database and its data. Maintain separate production and staging environments. Use explicit APIs, signed events, and stable external-ID mappings to connect bounded product domains. Do not create direct cross-database foreign keys or copy entire operational datasets between products.

The canonical architecture is the shared domain model, integration contracts, ownership rules, and versioned migrations in source control—not a single physical database.

No production schema changes, data migrations, database deletion, database merging, Vercel deployment, or production release are authorised by this decision.

## 2. Existing environment inventory

### Ekhaya Hub

- Production Supabase project: `rlylfwvxxdxzmicxjbiy` (project name: `ekhaya-ecommerce`).
- Staging Supabase project: `bbhuplohlpxhyqvoiwel` (project name: `ekhaya-commerce-platform`).
- Both are active and must be retained.
- Production currently contains live profiles, stores, products, subscriptions, owner-portal activity, website analytics, and commerce structures. The read-only audit observed 4 stores, 14 products, 3 profiles, 4 subscriptions, 120 owner-portal activity records, and 475 website analytics records.
- Staging contains its own test data and a newer service catalogue / staff-booking model. Its data must also be preserved.

The Hub schemas are not interchangeable. Production's `public.service_bookings` is the existing legacy/travel-aware booking structure, with `product_id`, `service_name`, `starts_at`, `ends_at`, and travel snapshot fields. Production also has `service_booking_hours` and `service_booking_blackouts`.

Staging's booking model instead uses `store_services`, `service_bookings.service_id`, `requested_start`, `requested_end`, `assigned_staff_id`, `store_service_staff`, `store_service_hours`, and `store_service_staff_hours`. These two `service_bookings` definitions are structurally incompatible. Never replace the production table with the staging definition or assume matching migration version labels prove schema equivalence.

### Price Checker and existing Owner Portal

- Supabase project: `itxxnhcjjiynrmivexcb`.
- Retain its marketplace seller, partner, support-desk, billing, and owner-portal data.
- The existing `owner_portal` schema already contains `businesses`, `business_workspaces`, `workspace_members`, `workspace_modules`, `application_mappings`, `business_products`, `industry_templates`, and `module_catalog`.
- At audit time the central business/workspace/mapping tables were empty. `portal_integrations` currently defines Hub and Price Checker, not POS or Elevate.
- Treat this schema as the existing candidate control-plane registry, not yet as a proven authoritative registry. Prove account linking, business identity, workspace provisioning, permissions, and failure recovery before relying on it.

### Ekhaya POS

- Production Neon project: `patient-fire-76916232`, default branch `br-gentle-bar-bhcb7974`.
- Preview Neon project: `bold-violet-98046572`, default branch `br-solitary-bird-bgkfdgci`.
- Retain both databases.
- POS owns POS sales, sale items, POS receipts/invoice numbering, stock movements, POS subscriptions, and cashier operations. Its preview schema contains additional capabilities such as quotations, cashier shifts, staff profiles, and loyalty. Those features must be tested and promoted deliberately; preview is not automatically production truth.
- POS remains a bounded service with its own Neon database and can continue to operate standalone. Integration with Hub must not require merging its database into Supabase.

### Ekhaya Elevate

Ekhaya Elevate remains a separate application and database. It connects to Central through explicit product contracts; its prospecting, campaign and growth-workflow records remain Elevate-owned.

### Ekhaya K53 — specialist driving-school application

Ekhaya K53 is a first-class specialist application in the Ekhaya Central ecosystem. It is not a Hub feature, not a generic website template, and not one of the six general Hub industry experiences.

- Repository: `Luxolog/coki-driving-school`.
- Database: retain Neon PostgreSQL and the existing K53 project/data; do not migrate K53 to Supabase.
- Authentication: Neon Managed Auth.
- Hosting direction: Cloudflare Pages and Cloudflare Workers.
- Known implementation branch: `implementation/neon-production-foundation` (208 commits ahead and 1 behind GitHub `main`; draft PR #7 remains open and unmerged).
- Neon project: `twilight-smoke-54931391`, PostgreSQL 17. The Neon default `main` branch has Auth system tables but no public K53 application tables; the separate `implementation` branch contains 11 public K53 tables and the Neon Auth schema.
- The implementation branch contains 132 questions across Demo (4), Test 1 (64) and Test 2 (64), with 61 diagram references verified against repository assets. The three assessments are configured for 60 minutes and a 90% pass mark and remain unpublished.
- A separate `cloudflare-pilot-foundation` branch uses D1 and is a stale pilot scaffold, not the canonical Neon implementation. Do not merge it into the Neon-backed application.
- The current K53 runtime-role configuration is not release-ready: `coki_app` owns the application tables and still has `CREATEDB`/`CREATEROLE`; the prepared least-privilege migration 0009 has not been applied. The K53 technical audit records this and other release gates in `docs/EKHAYA-K53-TECHNICAL-AUDIT-2026-12-16.md` in the K53 repository.

**K53 owns:** driving-school records, learner records, enrolments, question bank, assessment definitions, attempts, answers, scoring, results, progress and K53-specific permissions. The 16 December 2026 read-only audit found that the current K53 schema has no `schools` table or school/workspace foreign keys; it is currently a single-school Coki implementation, not yet a proven multi-school SaaS tenancy model. Define and test tenant isolation before onboarding multiple independent schools.

**Central Platform owns:** the cross-product business/workspace identity and application mapping, product registration, approved subscription/entitlement coordination and authorised owner-level reporting. Central must not become a second learner or assessment database.

**Integration contract:** link a school to a Central business/workspace only through authenticated, explicit, auditable ownership proof and stable external IDs. Do not link by email match alone. Define school-admin, instructor and learner roles separately. K53's core learner and assessment workflows must remain operational if Hub or another Central product is unavailable.

K53 acceptance must cover learner registration/login, verification and recovery, school administration, image-based questions, one question per page, answer selection, next-question progression, randomisation, explanations, timed practice, scoring, pass marks, attempt history, progress and learner access/payment controls. The current audited schema/API do not yet implement question/answer randomisation or question explanations; these remain explicit product gaps if required for release. Verify the Cloudflare test environment before any release. No K53 deployment or database change is authorised by this architecture decision.

## 3. Canonical domain ownership

| Domain | System of record | Boundary |
|---|---|---|
| Cross-product business identity and workspace/product mapping | Existing Owner Portal registry, only after its empty registry and account-linking flow are validated | Registry stores identifiers, relationships, status, and module assignments—not duplicate operational records |
| Hub merchant account, store, storefront, online catalogue, online orders, Hub bookings, Hub subscription entitlements | Ekhaya Hub | Hub production remains live source of truth; staging is the acceptance environment |
| POS products as operational POS records, POS sales, stock ledger, shifts, quotations, POS receipts, POS billing | Ekhaya POS / Neon | POS remains independently deployable and independently persisted |
| Marketplace seller/partner records, marketplace search and price intelligence, support desk | Price Checker / existing Supabase project | Do not migrate or duplicate this operational data into Hub |
| Growth prospects and Elevate workflows | Ekhaya Elevate | Handoff to Hub through explicit conversion/provisioning contracts |
| Specialist driving-school/learner learning and testing workflows | Ekhaya K53 / Neon | Retain specialist application boundary; central identity and entitlement links are explicit mappings only |

## 4. Cross-product integration rules

1. **Business identity:** use a stable Ekhaya business/workspace identifier in the control plane, mapped to the existing Hub store/workspace ID and POS business ID. Never link accounts by matching email addresses alone.
2. **Account linking:** require an authenticated, explicit, auditable linking flow with a short-lived, single-use proof. Do not merge Supabase Auth and Neon/Better Auth user tables.
3. **No direct database coupling:** applications call authenticated server-side APIs or consume signed, idempotent events. Do not expose service credentials to browsers.
4. **Product identity:** a linked Hub product and POS product need an explicit external-ID mapping. Do not assume their UUIDs are equal.
5. **Product data:** Hub owns storefront-facing product content and publication. POS owns POS-specific operational records and the stock movement ledger. For a linked business, POS stock is the operational stock authority; Hub inventory values become a controlled projection and online checkout must reserve/commit stock through an idempotent integration. For a Hub-only merchant, existing Hub inventory behaviour remains unchanged.
6. **Orders and sales:** Hub online orders remain Hub records; POS counter sales remain POS records. Share lifecycle summaries/events for reporting without copying whole transaction tables or creating duplicate invoices.
7. **Bookings:** Hub owns service catalogue and booking workflows. POS may receive a confirmed billable service/sale reference, but does not become the booking system of record.
8. **Owner reporting:** the Owner Portal obtains authorised summaries from each product's API or event-fed read model. It must not query product databases directly or become a second source of truth for transactions.
9. **Subscriptions:** Hub, POS, Price Checker, Elevate and K53 entitlements remain product-scoped. Do not conflate a Hub subscription with a POS or K53 entitlement.
10. **K53 learner data:** learner, school, enrolment, question, attempt and result data remain in K53's own Neon-backed application. The Owner Portal receives only authorised summaries through the K53 API/event contract.

## 5. Canonical Hub booking evolution

The target service-booking capability is a reusable service catalogue with staff assignment, business hours, staff-specific hours, blackout handling, overlap prevention, booking lifecycle, and travel-aware booking where relevant.

Production's current legacy booking records and columns must remain readable and intact. The production migration design must be additive and compatibility-preserving: retain legacy fields and endpoints during transition, introduce or extend normalized service/staff structures, backfill only where mappings are unambiguous, and provide explicit handling for records that cannot be mapped. Do not drop or rename legacy columns/tables as part of the first migration.

Staging's normalized model is the candidate to validate, not a schema to copy wholesale into production. The exact migration must be designed against the production schema and rehearsed against a faithful production-schema/data copy before production execution.

## 6. Environment and migration policy

- Production and staging remain separate Supabase projects.
- Staging is not to be reset, overwritten, repurposed, or discarded.
- The existing staging data is retained.
- Versioned migration files in the Hub repository are the reviewed source of truth. Migration history, actual schema, RPC signatures, triggers, RLS policies, grants, storage policies, and data must all be reconciled; migration version labels alone are insufficient.
- Changes are additive first. Keep legacy read/write compatibility until acceptance tests pass.
- Test authentication, merchant onboarding, workspace creation, storefront publishing, online checkout, payment callbacks, stock reservation/release, booking creation/availability/overlap/staff assignment/travel, Owner Portal summaries, and POS account/product/stock/sale integration in staging.
- Because current staging is not a faithful copy of production's legacy schema, staging feature acceptance alone does not prove the production upgrade path. Preserve staging and use a separate, temporary production-schema rehearsal copy/branch for the exact upgrade rehearsal; do not overwrite the existing staging project.
- Compare row counts, primary keys, foreign keys, constraints, RPC signatures, RLS policies, grants, storage objects, and representative workflows before and after rehearsal.
- Prepare a tested rollback/containment plan. The first production rollout must not delete legacy structures or irreversibly rewrite live records.
- Production migration requires a separate, explicit owner approval after staging acceptance and rehearsal sign-off. No production deployment is implied.

## 7. Execution sequence — no new isolated features

1. **Architecture and inventory freeze:** document all existing Hub/Owner Portal/POS/K53 schemas, migrations, RPCs, triggers, RLS/grants, storage, identity providers, and data ownership.
2. **Reconcile canonical migrations:** compare repository migration files with both Hub databases; identify missing, divergent, and incompatible objects. Establish a single ordered migration lineage without rewriting or erasing applied production history.
3. **Booking compatibility design:** define the additive production upgrade from the legacy booking model to the normalized service/staff model.
4. **Staging proof:** implement the candidate migration and API contracts in the preserved staging environment; run the full acceptance suite.
5. **Production-schema rehearsal:** rehearse the exact migration against a faithful copy of production structure and representative data, without touching production.
6. **POS integration proof:** validate account linking, business mapping, product mapping, stock authority, online-order reservations, POS sale events, idempotency, retries, and disconnected-system behaviour.
7. **K53 integration and acceptance proof:** reconcile the K53 migration lineage and least-privilege runtime role; verify first-owner setup and learner/assessment workflows; define school/workspace linking, role boundaries, entitlement checks and authorised reporting. Preserve K53's independent Neon database and Cloudflare Pages Functions runtime.
8. **Industry-template alignment:** represent the six agreed Hub industry experiences independently from the K53 specialist application.
9. **Release review:** publish schema diffs, test evidence, data reconciliation results, rollback plan, and remaining risks for owner review.
10. **Production migration:** only after explicit approval. Keep existing production data and legacy compatibility intact.

## 8. Explicit non-goals

- No database merge.
- No database deletion or staging reset.
- No replacement of Hub production with staging.
- No direct cross-database foreign keys.
- No new isolated feature while architecture, data ownership, and integration contracts remain unresolved.
- No production migration, Vercel preview deployment, or production deployment without explicit approval.

## 9. Audit security finding

The read-only Supabase audit of `itxxnhcjjiynrmivexcb` reported RLS disabled on these three `private` tables:

- `private.payment_webhook_events`
- `private.billing_notification_queue`
- `private.partner_support_search_usage`

This is a critical security finding requiring policy review. Do not apply the following blindly: enabling RLS without appropriate service-side policies may block legitimate worker access. Review intended callers and policies first, then approve a controlled remediation.

```sql
ALTER TABLE "private"."payment_webhook_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "private"."billing_notification_queue" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "private"."partner_support_search_usage" ENABLE ROW LEVEL SECURITY;
```
