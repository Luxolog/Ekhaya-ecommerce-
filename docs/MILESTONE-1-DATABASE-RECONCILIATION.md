# Milestone 1 — Ekhaya Central Database and Repository Reconciliation

**Status:** Audit findings recorded; architecture reconciliation not yet signed off.  
**Date:** 16 December 2026  
**Method:** Read-only inspection of connected Supabase, Neon and GitHub resources.  
**Change boundary:** No database writes, migrations, branch merges, resets, deployments or production changes were performed.

## Executive finding

Ekhaya Central currently spans multiple independent product databases and application repositories. The systems are not schema-equivalent, and some repository branches and database migration histories are out of alignment. The correct target remains one canonical architecture with bounded product ownership, explicit integration contracts, separate production/staging environments, and no database merge.

The Hub booking schemas are incompatible. POS preview has capabilities absent from POS production and has migration-source divergence. The Owner Portal registry is a useful control-plane foundation but is not yet operationally connected to all products or all six agreed industry experiences.

## 1. Ekhaya Hub — Supabase production and staging

### Environment inventory

| Environment | Project ID | Project name | Status |
|---|---|---|---|
| Production | `rlylfwvxxdxzmicxjbiy` | `ekhaya-ecommerce` | ACTIVE_HEALTHY |
| Staging | `bbhuplohlpxhyqvoiwel` | `ekhaya-commerce-platform` | ACTIVE_HEALTHY |

Both projects were inspected read-only and must remain intact.

### Actual public-schema comparison

- Production: 48 public tables.
- Staging: 36 public tables.
- Common table names: 32.
- Production-only tables: 16.
- Staging-only tables: 4.

Production-only tables include:
- `invoices`
- `order_status_history`
- `platform_billing_transactions`
- `deployment_approvals`
- `platform_subscription_payments`
- `order_checkout_tokens`
- `order_fulfillment_events`
- `store_enquiries`
- `platform_subscription_webhook_events`
- `owner_portal_api_nonces`
- `owner_portal_admin_actions`
- `eft_payment_proofs`
- `eft_proof_tokens`
- `owner_portal_activity_events`
- `service_booking_hours`
- `service_booking_blackouts`

The 130 observed records in `owner_portal_activity_events` are production data and must be preserved.

Staging-only tables:
- `store_services`
- `store_service_staff`
- `store_service_hours`
- `store_service_staff_hours`

Observed production data includes 4 stores, 14 products, 3 profiles and 4 store subscriptions. Staging has 1 store, 2 profiles and 1 store subscription. These counts are audit observations, not a complete backup or data reconciliation.

### Booking incompatibility — release blocker

Production's `public.service_bookings` is the legacy/travel-aware table with:
- `product_id`, `service_name`
- `starts_at`, `ends_at`
- customer and owner notes
- `brand_code`
- travel origin/address, distance, drive time, buffer and travel-required fields
- statuses including `requested`, `confirmed`, `in_progress`, `completed`, `cancelled`, `no_show`

Production also has `service_booking_hours` and `service_booking_blackouts`.

Staging's `public.service_bookings` is a different table with:
- `service_id`
- `requested_start`, `requested_end`
- `assigned_staff_id`
- service address, customer/merchant notes and cancellation reason
- statuses including `requested`, `confirmed`, `in_progress`, `completed`, `cancelled`, `declined`

Staging's normalized catalogue and staff model consists of `store_services`, `store_service_staff`, `store_service_hours`, and `store_service_staff_hours`.

**Unsafe migration pattern found:** the staging migration `20261215210000_service_catalogue_and_booking_foundation.sql` creates `public.service_bookings` using `CREATE TABLE IF NOT EXISTS`. On production, the existing table already has that name, so the create statement would not transform the legacy table. The rest of the migration assumes the new `service_id` column and related relationships. It is therefore not safe to apply this staging migration directly to production.

### Booking RPC and policy differences

Production exposes:
- two overloads of `create_public_service_booking`
- `get_public_service_booking_slots`
- `get_public_service_booking_origin`
- travel-aware booking submission and related functions

Staging exposes:
- `get_public_service_available_slots`
- `prevent_service_booking_overlap`
- normalized service/staff availability policies
- public insert policy for requested bookings

Production and staging have different booking RPC signatures, policy names, role grants and triggers. In particular, the staging overlap trigger checks service-level and assigned-staff conflicts and business/staff hours. Production's current booking table does not have the normalized staff/service foreign keys.

**Required approach:** design a forward-only production compatibility migration. Preserve the existing booking table, its columns, IDs, records, travel snapshots, RPCs and clients. Add normalized catalogue/staff structures alongside it, then introduce explicit mapping/compatibility logic. Do not rename or drop legacy columns or replace the existing table in the first release.

### Migration history and repository source

- Production database migration history: 104 entries.
- Staging database migration history: 56 entries.
- The current Hub implementation branch is `test/milestone-3-pilot-acceptance`.
- Comparing that branch with `main` reports 266 commits ahead and 0 behind.
- The branch contains the booking migration files `20261215210000` through `20261215215000`, whereas live database migration histories contain different timestamp/version labels for related booking migrations.
- Production history also contains travel-aware booking migrations that are not represented by the same migration sequence as staging's normalized booking feature.

This is a migration lineage reconciliation issue. Do not infer that similarly named migrations are identical, safely replayable or in sync. Reconcile file checksums, SQL contents, applied versions, actual schema, RPC signatures, triggers, policies and grants before defining the canonical migration sequence.

### Existing Hub acceptance document is stale relative to the live staging audit

The branch's `docs/PILOT-ACCEPTANCE.md` reports 50 branch migration files and 51 applied staging migration entries, and says the staging Auth project has no users and the inspected main tables have zero rows. The current read-only database audit sees 56 migration entries, 2 profiles and 1 store. The document's earlier staging snapshot must be updated before it is used as current acceptance evidence.

The same document states:
- no preview deployment was created;
- staging-only `SUPABASE_SECRET_KEY` is missing;
- PayFast sandbox credentials are not configured;
- preview SMTP settings are not configured;
- browser acceptance remains blocked.

This report does not create or authorise a preview deployment. The browser, sandbox-payment and SMTP gates remain to be proven.

## 2. Ekhaya POS — Neon production and preview

### Environment inventory

| Environment | Neon project | Branch |
|---|---|---|
| Production | `patient-fire-76916232` | `br-gentle-bar-bhcb7974` (`main`) |
| Preview | `bold-violet-98046572` | `br-solitary-bird-bgkfdgci` (`preview`) |

Both databases are retained.

### Schema and migration differences

Production has the foundational tables for auth, business memberships, businesses, products, sales, sale items, inventory movements, subscriptions, subscription events, invoice counters and webhook events. Its migration history has 9 entries (0001–0009). Exact count queries returned 0 businesses, 0 products, 0 sales and 0 subscriptions at audit time.

Preview has 18 migration entries and adds:
- `quotations`
- `cashier_shifts`
- `staff_profiles`
- `loyalty_customers`
- `loyalty_points_ledger`
- `loyalty_settings`
- `staff_points_ledger`
- `subscription_payments`
- `owner_portal_api_nonces`

Preview had estimated catalog counts of 2 businesses, 16 products, 4 auth users and 1 subscription. These are preview data and must not be promoted or discarded without explicit reconciliation.

### POS repository branch drift

- Repository: `Luxolog/Ekhaya-POS`.
- `development` compares with `main` as 286 commits ahead and 1 behind.
- `release/pos-working-product` compares as 191 ahead and 1 behind.
- `release/pos-working-product-final` compares as 302 ahead and 1 behind.
- Preview-only migrations 0014–0017 were found on `feature/restaurant-loyalty-staff-preview`, not on `development` or `release/pos-working-product-final`.
- The preview database's applied history includes two distinct migration files beginning with `0011`: merchant documents/quotations and owner-portal API nonces. The migration runner records filenames, but the duplicate ordinal is ambiguous and should be corrected with a reviewed, non-destructive numbering convention for future migrations.

The POS product specification and README state:
- standalone, online-only POS;
- one user per business;
- maximum 30 active products;
- digital invoices/receipts;
- customer payments recorded as received externally;
- no Hub integration as a runtime dependency;
- no staff/multi-user roles or loyalty programme.

The preview branch introduces staff, cashier shifts and loyalty features that are outside the current written POS scope. These must remain preview-only until the owner approves an explicit scope change. Do not treat their presence in preview as approval to promote them.

**Required approach:** preserve Neon as the POS operational database. Keep POS independently usable. Integrate optional business identity, product mapping, stock coordination and reporting through authenticated APIs/events. Do not add cross-database foreign keys or make POS depend on Hub availability for its core sale workflow.

## 3. Price Checker and existing Owner Portal control plane

- Supabase project: `itxxnhcjjiynrmivexcb`.
- Existing data includes marketplace seller/partner, support-desk, billing, analytics, owner access and security structures.
- The `owner_portal` schema already has business registry, workspaces, members, modules, industry templates, application mappings, product registry and integration registry.
- At audit time, `owner_portal.businesses`, `business_workspaces`, `workspace_members`, `workspace_modules` and `application_mappings` had zero records.
- `portal_integrations` contains only Ekhaya Hub and Price Checker, both with status `not_configured`.
- There are no corresponding registry integration records for POS or Elevate.
- `business_products` contains five product records; statuses include Hub and Price Checker as active, while Ekhaya POS, Ekhaya Elevate and Ekhaya Businesses are development.
- Existing Hub Edge Functions include `owner-portal-dashboard`, `owner-website-analytics`, and `elevate-prospect-sites`. Their existence does not prove that the Owner Portal's registry, account links or application mappings are configured and working end to end.

The Owner Portal is a candidate control-plane registry, not yet a proven canonical business identity authority. Before it is relied upon, prove authenticated account linking, ownership proof, idempotent workspace provisioning, revocation, permissions, API authentication, retries, and failure recovery. Never link accounts by email match alone.

### Critical RLS finding

The read-only Supabase table audit flagged RLS disabled on:
- `private.payment_webhook_events`
- `private.billing_notification_queue`
- `private.partner_support_search_usage`

This is a critical security finding. Do not enable RLS blindly. First identify trusted worker/service callers and define the required policies; enabling RLS without policies could block legitimate processing. The security remediation must be reviewed and approved separately.

## 4. Ekhaya Elevate

The connected Neon project `polished-sky-43270479` (`ekhaya-elevate`) contains its own business, profile, subscriptions, campaigns, contacts, generated content, analytics, tracking, audit, billing, automation and integration tables.

Retain Elevate as its own product/data boundary. Its integration into the Central control plane is not yet represented by a configured `portal_integrations` record. Hub's `elevate-prospect-sites` function is an existing integration touchpoint, not proof of complete cross-product onboarding or lifecycle synchronization.

## 5. Ekhaya K53 — specialist driving-school application

**Architecture classification:** Ekhaya K53 is a first-class specialist application in the Ekhaya Central ecosystem. It is not a Hub feature, not a generic website template, and not a seventh industry label. It must be represented explicitly in the central product registry and integration/ownership map while retaining its own operational application and database boundary.

### K53 technical audit results — 16 December 2026

The dedicated read-only audit is recorded in [Ekhaya K53 Technical Audit](https://github.com/Luxolog/coki-driving-school/blob/implementation/neon-production-foundation/docs/EKHAYA-K53-TECHNICAL-AUDIT-2026-12-16.md).

- Repository: `Luxolog/coki-driving-school`.
- Current implementation branch: `implementation/neon-production-foundation`, 208 commits ahead and 1 behind `main`; draft PR #7 remains open, unmerged and reported not mergeable.
- Neon project: `twilight-smoke-54931391`, PostgreSQL 17, region `aws-eu-central-1`.
- Neon `main` branch contains Neon Auth system tables but no public K53 application tables. Neon `implementation` branch contains 11 public K53 tables and the Neon Auth schema.
- Implementation database snapshot: 3 assessment definitions, 132 questions, 1 school-access settings row; zero Auth users, admin members, learners, attempts, answers, access allocations and payment records.
- Demo (4 questions), Test 1 (64) and Test 2 (64) are configured for 60 minutes and a 90% pass mark. All remain unpublished.
- 61 database diagram references were checked against the implementation repository; all 61 resolve to repository assets.
- Learner portal source implements one question at a time, displays the current question's diagram and options, and provides Previous/Next navigation with server answer saves. All 61 diagram references resolve in the repository. Mobile/desktop visual acceptance remains outstanding.
- Two requested capabilities are not implemented in the audited path: question/answer randomisation (the API uses source order and stored option order) and explanations (the question schema has no explanation field and the answer-review API returns only the correct option).
- The current K53 schema has no `schools` table or school/workspace foreign keys on learners/admins/assessments/access records. It is currently a single-school Coki implementation, not a proven multi-school SaaS tenancy model. This must be designed before onboarding independent driving schools.
- The current runtime database role `coki_app` owns all 11 public tables and still has `CREATEDB` and `CREATEROLE`. It can also modify `admin_members`. No `coki_owner` role exists. RLS is disabled on the public application tables and no public policies were found. This is a release-blocking least-privilege issue.
- Migration `0009_separate_runtime_and_owner_roles.sql` is present as reviewed preparation only and has not been applied. Do not run it without separate explicit `APPROVE` authorisation.
- The K53 database has no discoverable migration ledger. The source contains duplicate one-active-attempt index migrations: numbered `0007` and `migrations/20261214_assessment_attempt_guards.sql`. The live index name matches the latter, not the former. Establish one canonical lineage without dropping or recreating the existing index.
- The separate `cloudflare-pilot-foundation` branch is a stale D1 pilot scaffold (8 ahead/268 behind `main`), with only a health endpoint. It is not the current Neon implementation and must not be merged into it.
- The Neon-backed implementation uses Cloudflare Pages Functions. The manual deployment workflow requires exact `APPROVE`. An existing Cloudflare Git integration attempted a PR build on draft PR #7; its bot reported **Failed / Not deployed**. Review that external automatic preview integration before further PR activity.
- At the audited implementation commit, Coki CI and Ekhaya Security Scanning passed; the auxiliary Android APK workflow failed. PR notes also record a dependency-review API 403 permission failure. No successful hosted browser acceptance or Pages deployment was verified.

### K53 ownership and integration boundary

K53 owns school and learner records, enrolments, question bank, assessment definitions, attempts, answers, scoring, results, progress, payments/access allocations and K53-specific permissions in its Neon-backed application. The Central Platform may provide authenticated school/business-workspace mapping, product registration, entitlement coordination and authorised owner-level reporting. It must not duplicate learner or assessment records into Hub or the Owner Portal.

Account linking must be explicit and authenticated, with stable external identifiers and auditable ownership proof. Never link a school or learner to a central account by email matching alone. Define school-admin, instructor and learner roles independently from merchant roles. K53 must remain usable for its core learner and assessment workflows if Hub or another Central product is unavailable.

### K53 remaining acceptance and integration work

- [x] Read-only repository, branch, Neon project/branch, schema, auth and question-bank audit.
- [x] Verify the 132-question bank, assessment settings, image references and one-question-at-a-time source implementation.
- [ ] Reconcile the 208-ahead/1-behind implementation branch and draft PR #7 before any merge decision.
- [ ] Establish one canonical migration lineage; document duplicate index migration and absence of a migration ledger.
- [ ] Review and separately approve least-privilege runtime-role hardening; verify effective role/table grants before hosting real learner data.
- [ ] Complete first-owner registration and OTP verification through the application, then use the guarded owner bootstrap on the implementation branch only.
- [ ] Confirm SMTP inbox delivery and password-reset callback behaviour.
- [ ] Verify Cloudflare Pages project/runtime variables and control the external automatic PR-preview integration.
- [ ] Design and test multi-school tenancy and school/workspace ownership isolation before treating K53 as a multi-school SaaS product.
- [ ] Implement and test question/answer randomisation and explanations if retained as required product criteria.
- [ ] Complete real browser acceptance for learner registration, profile approval, access allocation, image display, answer save/retry, Next/Previous, reload/resume, timed submission, scoring, answer review, results and school administration.
- [ ] Define and test K53-to-Central school/workspace, entitlement and reporting contracts without moving K53 operational data.

The K53 technical audit was read-only. No K53 SQL writes, migrations, role changes, Auth user creation, branch merges, deployments, preview publications, DNS changes or production changes were performed.

## 6. Six agreed industry experiences

The agreed six experiences are:
1. Retail.
2. Restaurants.
3. Cleaning businesses.
4. Salons and beauty.
5. Consultants.
6. Other businesses.

The current Owner Portal `industry_templates` registry contains only five active templates:
- `cleaning_services`
- `driving_school`
- `online_store`
- `restaurant`
- `retail`

The registry does not currently represent dedicated Salons & Beauty, Consultants, or Other Businesses templates. `online_store` is a commerce channel/template, not a substitute for a complete industry workflow. `driving_school` is a specialist experience and must preserve the specific K53/driving-school requirements; it does not replace one of the six agreed starting categories.

Do not implement these as six cosmetic labels over a generic site. Each must have its own workflow needs and module composition, while sharing identity, permissions, billing and reusable infrastructure.

## 7. Repository source-of-truth decisions

### Hub repository

- Repository: `Luxolog/Ekhaya-ecommerce-`.
- Working integration branch: `test/milestone-3-pilot-acceptance`.
- This branch is 266 commits ahead of `main` and contains the current checkout, stock, booking, migration and pilot acceptance work.
- The separate `architecture/ekhaya-central-platform` branch is 31 commits ahead and 189 behind `main`; it is diverged/stale relative to main and must not be merged as a baseline without a deliberate review.
- Keep using the existing test branch for the reconciliation work; do not merge it or deploy it as part of this milestone.

### POS repository

Keep the POS production schema and preview schema as separate migration targets. The `development`, release and preview-feature branches are not interchangeable. Select a canonical POS source branch only after migration history, source files, CI evidence, current code and product scope have been reconciled.

## 8. Canonical cross-product ownership rules

| Domain | System of record |
|---|---|
| Business/workspace identity and application mapping | Owner Portal registry, after it is proven and populated |
| Hub stores, storefronts, online products/orders, Hub bookings and Hub subscription | Hub Supabase |
| POS counter sales, POS stock ledger, POS invoices and POS subscription | POS Neon |
| Marketplace seller/partner and price intelligence data | Price Checker Supabase |
| Elevate prospecting, campaigns, marketing workflows and Elevate subscriptions | Elevate Neon |
| Specialist driving-school/K53 learning and testing workflows | K53 application/database |

Cross-product references must use stable external IDs with explicit mapping records. Do not assume UUIDs match between projects. Do not copy whole operational tables into the control plane. Use server-side authenticated APIs and signed, idempotent events; maintain independent transaction ownership.

For merchants who explicitly link Hub and POS, POS remains the stock movement authority for POS sales. Hub online orders must coordinate stock reservations through a tested contract before a shared stock view is advertised. Hub-only merchants retain existing Hub stock behaviour. Hub orders and POS sales remain distinct transactions and must not issue duplicate invoices.

## 9. Milestone 1 exit criteria

Milestone 1 is **not yet complete**. It can be signed off only after:

- [ ] Full Hub migration-file to production/staging migration-history reconciliation, including checksum and source SQL comparison.
- [ ] Complete Hub table/column/constraint/index/view/RPC/trigger/policy/grant/storage comparison.
- [ ] Booking compatibility design with legacy record preservation, explicit ID mapping and RPC versioning.
- [ ] Hub staging migration replay and automated acceptance suite, without resetting or overwriting existing staging.
- [ ] Exact production-schema rehearsal on a separate temporary copy/branch, not the existing staging project.
- [ ] POS production/preview/source migration reconciliation, including duplicate 0011 ordinals and approved scope.
- [ ] Owner Portal account-linking and workspace-provisioning contract proof.
- [ ] Six industry template registry alignment.
- [x] Read-only K53 repository, Neon schema/data, auth configuration, question-bank and implementation branch audit recorded.
- [ ] K53 migration-lineage reconciliation, least-privilege runtime role review, first-owner activation and browser acceptance.
- [ ] API/event contract and ownership map for Hub, POS, Price Checker, Elevate and K53, including K53's independent Neon/Auth/Cloudflare boundary and explicit school/learner identity-linking rules.
- [ ] Updated, current acceptance evidence and rollback/containment plan.

## 10. Explicit safety boundary

This milestone was read-only. No SQL writes, migrations, data updates, branch merges, database resets, deployments, preview deployments or production deployments were performed.

Next work should remain reconciliation and test design. Do not start an isolated feature. Do not migrate production until the exact upgrade has passed staging and a faithful production-schema rehearsal, and the owner separately approves the production migration.
