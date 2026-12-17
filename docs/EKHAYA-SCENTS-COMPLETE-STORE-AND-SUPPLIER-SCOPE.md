# Ekhaya Scents — Complete Hub Store & Operations Scope

**Status:** Full-scope execution baseline; requirements are not implementation-complete until each module is coded, integrated, and accepted.
**Repository:** `Luxolog/Ekhaya-ecommerce-`
**Branch:** `feat/ekhaya-scents-merchant-parity-audit`
**Source storefront:** `Luxolog/ekhaya-scents-store`
**Goal:** Rebuild the complete Ekhaya Scents business storefront and operating workflows inside Ekhaya Hub, retaining existing journeys and adding first-class supplier operations. No parallel cart, checkout, order engine, customer login, or payment implementation.

## Non-negotiable delivery principles

1. Audit the source website, repository, Hub modules, database schema, migrations, permissions, existing dashboards and workflows before coding. Maintain one feature inventory and one acceptance checklist; do not recreate capabilities Hub already provides.
2. Build one integrated store experience with shared Hub commerce services and Scents-specific configuration/extensions. Supplier, reseller, customer, merchant-operator and platform-admin experiences are distinct roles with least-privilege permissions—not one generic dashboard with labels.
3. Implement complete vertical slices including UI, database/schema, server-side authorization, validation, audit history, notifications, reporting and tests. No decorative buttons, fake data presented as live, client-only price rules, unconnected forms, or “coming later” placeholders counted as done.
4. Preserve the green-accented Ekhaya Scents design direction alongside Origin's premium identity. Audit the original store assets and agreed newer design; do not substitute a simplified black-and-gold concept page for the full store.
5. Keep the existing standalone store untouched until the Hub implementation passes acceptance. No production deployment, merge, DNS/domain cutover, live catalogue/customer/supplier data changes, or production payment configuration without explicit approval.
6. Keep Ekhaya Scents as its separate CIPC-registered legal entity; never represent it as Ekhaya Technologies' trading name or operation.
7. Reconcile contradictory legacy catalogue, promotion, shipping, reseller and rewards data against the owner's current approved business rules before live activation. Never silently choose conflicting prices or duplicate SKUs.

## A. Customer-facing storefront — full parity

- Full homepage, header/navigation, footer, brand story, campaign/banner content, green-accented design, Origin brand presentation and responsive layouts.
- Product catalogue and collections for signature fragrances, home fragrance, car fragrance, bundles and other source-approved categories.
- Complete product detail pages: imagery, description, size/volume, SKU/variant, stock/availability, price, compare-at price, scent meaning and top/heart/base notes where applicable.
- Product discovery: text search, category filters, gender/collection filters as supported by source, sorting, related products and scent detail panels.
- Product quantity and variant controls, add-to-cart, persistent cart, cart editing/removal and promotion display.
- Store-owned bundle SKUs and automatic promotions must be distinct, explicitly modelled rules; no double-discounting.
- Customer registration/login, account profile/address management, order history, order detail, status and communication preferences using Hub identity.
- Shared Hub checkout and order engine: delivery/collection options, address validation, merchant-defined delivery fee/rules, order totals, customer consent, payment selection, order confirmation and error/retry states.
- PayFast sandbox integration via Hub's existing secure merchant payment service; server-side signed callback/ITN validation, idempotency, pending/paid/failed/cancelled/refunded states and order/payment reconciliation.
- Customer email notifications for account/order/payment/fulfilment events, plus consent-based newsletter capture, unsubscribe and privacy handling.
- All original policy/content journeys: shipping, returns/refunds, privacy, terms, contact/help, reseller, rewards/loyalty and other source pages. Audit original links/assets/content and migrate or deliberately document any gap.
- SEO metadata, canonical URL, social sharing images, favicon, accessible semantics, keyboard navigation, responsive/mobile performance and image alt text.

## B. Merchant operations and order fulfilment

- Scents merchant dashboard within Hub's existing merchant dashboard architecture, not a duplicate store admin.
- Product/catalogue/SKU/variant/media/category/price/stock management with safe draft/publish workflow.
- Order queue, order detail, payment state, customer/order information, packing/fulfilment status, shipment/collection, tracking reference, cancellations, refunds/returns and customer notifications.
- Stock movement ledger and low-stock alerts; reserve/release inventory for orders and avoid overselling under concurrent checkout.
- Sales, order, product, promotion, stock and fulfilment reporting with filters/date ranges and export where supported.
- Staff/operator access and auditable permissions; tenant isolation at database and server layer.

## C. Supplier management — first-class core module

### Supplier identities and portal
- Supplier directory and supplier account records with legal/business name, contacts, address, supplier category, tax/VAT details where relevant, payment terms, currency, lead times, delivery methods, minimum order quantities, status and notes.
- Separate supplier account type, supplier portal/dashboard and permissions; suppliers must not receive merchant/customer/platform-admin access by default.
- Supplier onboarding/application, review, approval/rejection, suspension, document collection, declarations/authorizations and verification status/history.
- Secure supplier document uploads and expiry/renewal reminders for relevant declarations, authorization letters, compliance documents, invoices and delivery documents.
- Supplier-owned catalogue/offer management: item name, supplier SKU, material/product description, pack/volume, unit of measure, wholesale price, price validity, MOQ, lead time, available quantity, substitutions and catalogue version.
- Supplier offer comparison by unit-normalized cost, pack size, MOQ, lead time, quality/test status, delivery cost and payment terms. Preserve historical quotes and supplier price changes.

### Purchasing and inbound supply
- Purchase requisitions and draft purchase orders; approval controls; PO number, line items, quantities, agreed price, taxes/fees, delivery address, terms and expected delivery.
- PO lifecycle: draft → approval → sent → supplier acknowledgement → partially/fully dispatched → partially/fully received → discrepancy/return/closed/cancelled.
- Supplier portal to receive/respond to POs, confirm or propose changes, upload invoice/packing slip, enter dispatch details, carrier/tracking and delivery ETA.
- Goods receiving against PO with received/accepted/rejected quantities, lot/batch, expiry if applicable, damage/shortage/quality discrepancy, evidence and responsible user.
- Partial receipts, backorders, supplier returns/credit notes and discrepancy resolution; never mark ordered quantity as stock received without receipt.
- Purchase cost, landed cost, supplier bills, due dates, payment status, payment references, credit notes and reconciliation against PO + receipt + supplier invoice.
- Supplier performance and purchasing reports: spend, lead time, delivery reliability, price movement, quality/discrepancies, open POs, overdue bills and supplier status.
- Stock and production-material linkage: supplier-sourced oils, perfume base, bottles, caps, atomizers, labels, packaging, sprays, diffuser/car fragrance components and other owner-defined raw materials/consumables. Support materials used in blending/assembly/packaging, not only finished goods resold directly.
- Batch/lot traceability where applicable: supplier batch, receipt date, material batch, finished product batch/production run and affected SKU/order trace-back. Do not claim regulatory compliance features until reviewed and tested.

### Supplier marketplace / discovery (scope boundary)
- Supplier discovery/B2B directory and supplier catalogue browsing can be store/platform modules, but supplier accounts and private purchasing data must remain protected.
- Marketplace verification, declarations and authorization evidence are separate from a supplier's internal Scents approval; status and evidence must be explicit.
- No public supplier ranking or verified badge without defined criteria, evidence, review and audit trail.
- Supplier marketplace commission, vendor invoice and platform billing records must remain distinct from Scents supplier bills/payables and merchant/customer orders.

## D. Reseller and referral operations

- Reseller application, review, approval, account status, contact/suburb coverage and accepted terms.
- Secure account-based reseller pricing and quantity tiers calculated on server and persisted into order/line pricing; no localStorage flags or browser-side trust.
- Reseller catalogue/price list, eligible products, order placement through shared Hub checkout/order services and purchase/fulfilment history.
- Referral routing by customer suburb/area to approved active resellers, availability and coverage; record referral ownership and outcome.
- Referral/reseller attribution ledger tied to actual orders; commission/credit calculation, cancellation/refund reversals, reconciliation, payout records and audit history only when business rules are approved.
- Reseller reporting and customer handoff. Clearly distinguish reseller purchases/own fulfilment from website customer orders.
- Historical reseller prices and rules are not automatically current; owner approval required before activation.

## E. Loyalty, promotion and campaign operations

- Promotion rules and eligibility in shared server-side pricing engine; priority/stacking/exclusions, effective dates, limits, validation, display and order snapshot.
- Reconcile legacy Origin pair promotion R430, separate bundle product, sale/regular prices and reseller exclusions before configuring.
- Customer loyalty account and transaction ledger; eligible paid orders, returns/refunds reversals, expiry/limits, earning/redemption rules and checkout redemption validation.
- Source legacy reward calculator rules are not considered live policy until owner-approved and implemented with backend/order validation.
- Campaign and newsletter consent, campaign links/events, reporting and privacy-respecting unsubscribe.

## F. Platform and finance boundaries

- Reuse Hub shared identity, store catalogue, cart, checkout, orders, payment, notification and merchant admin services.
- Add Scents-only capabilities as tenant-scoped extensions and shared reusable modules only where appropriate; avoid Scents-specific fork of core commerce.
- Keep supplier roles/records, supplier purchase orders/bills/payables, reseller roles/records/attribution, customer orders/payments, platform vendor invoices/commissions and merchant subscriptions/billing as distinct entities and ledgers.
- Server-side authorization, RLS/tenant isolation, audit logs, secure file access, secrets management, idempotent financial operations and data retention controls.
- Ensure current Hub product entitlement/quota does not block Scents catalogue; resolve plan/store entitlement through the existing approved exception/invoice-based arrangement, without duplicating subscription systems or inventing billing status.
- Supplier purchases are operational procurement, not Hub merchant/customer checkout orders. Do not mix the two.

## G. Required test and acceptance matrix

### Functional
- Source-to-Hub page/feature inventory reconciled; every original live feature has a disposition: preserved, improved, intentionally retired with owner approval, or blocked with reason.
- All catalogue products/SKUs/variants/media and scent data mapped without duplicates or missing categories; price discrepancies resolved before live import.
- Customer browse/search/filter/detail/cart/account/checkout/order history works end-to-end.
- Promotions, reseller price tiers and loyalty calculations are server-side, repeatable and tested for edge cases.
- Supplier onboarding/verification, catalogue/quote, PO approval/send/acknowledgement, partial receipt, discrepancy, invoice matching, payment status and stock update work end-to-end.
- Supplier materials trace from purchase receipt to inventory and, where applicable, finished batch/stock.
- Merchant order fulfilment, supplier procurement and reseller operations are distinct but connected to the correct inventory/financial records.
- Notifications, policies, newsletter consent/unsubscribe, reports and exports work; no dummy success states.

### Security and data integrity
- Customer, supplier, reseller, Scents operator and Hub/platform admin permissions tested separately.
- Cross-tenant and cross-role read/write attempts denied.
- Prices, discounts, order totals, supplier costs, stock receipts, commissions and payment states cannot be trusted from client input.
- Duplicate payment callbacks, duplicate receipts, cancellations, refunds, partial fulfilment and concurrent stock updates are handled idempotently.
- Private supplier documents and financial data are not exposed publicly or to unrelated merchants/customers.

### UX and quality
- Approved green-touch design and full original store content/assets verified desktop/mobile.
- Accessibility, keyboard/focus, validation, empty/error/loading states and performance checked.
- Automated tests, typecheck/lint/build and isolated browser end-to-end scenarios pass; report exact commands/results, not assumptions.
- Test data is isolated; no production writes or live supplier/customer/payment actions during development.

## H. Delivery method — avoid duplicate work and repeated rework

1. Inventory and architecture reconciliation: inspect original store and Hub code/schema/routes/services; update one master checklist and identify existing reusable modules vs true gaps.
2. Design and data contract: establish role/permission matrix, supplier/PO/inventory/billing entities, catalogue mapping, promotion rules, and approved green-touch visual direction before feature coding.
3. Build complete integrated vertical slices in grouped workstreams: storefront/catalogue; shared customer commerce; merchant fulfilment/inventory; supplier procurement/portal; reseller/referral/loyalty; content/SEO/analytics/security.
4. Use one canonical data model and shared pricing/order/inventory services; avoid parallel implementations and one-off schema duplication.
5. Seed only isolated test records; validate migrations and rollback strategy; do not import live catalogue or supplier data before approval.
6. Run full integration/security/regression suite; close failures and audit the actual deployed preview.
7. Provide one complete test environment and clear feature-by-feature acceptance evidence. Do not call the store finished while any core flow is a mock, calculator-only, unconnected, or untested.
8. Production cutover, merge, live domain, payment activation and live data import require separate explicit approval.

## Current known facts / unresolved decisions

- Existing source audit records six Origin signature scents and additional home/car fragrance catalogue entries, but legacy source files conflict on product IDs, count, sale prices, bundle and promotions.
- Existing source reseller/rewards interfaces include prototype-only behavior; they require secure Hub-backed implementation, not direct copying as production functionality.
- Supplier module is now explicitly part of the full delivery scope and must be audited against existing Hub functionality before implementation to prevent duplication.
- Owner-approved current catalogue, supplier list/costs, procurement terms, shipping rules, reseller rules, loyalty policy and final green-touch design remain business sign-off items where source conflicts or missing decisions exist.
- This scope document itself is not evidence that the functionality has been implemented or tested.
