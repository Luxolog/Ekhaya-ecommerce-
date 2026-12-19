# Luxolo Store Builder and Ekhaya SEO Service

## Product direction

Luxolo is Ekhaya Digital's guided store-building assistant. Customer-facing copy must not use the term "AI". Describe Luxolo as a digital assistant, guided store builder, or Ekhaya business guide.

The current public chat assistant is the first step only. The store-building workflow must be a distinct authenticated merchant experience and must never expose merchant data through the public chat endpoint.

## Merchant journey

1. Merchant starts "Build my store with Luxolo" from the authenticated dashboard.
2. Merchant describes their business, audience, products/services, location, preferred style, and any existing brand assets.
3. Luxolo prepares a **draft blueprint**: store name/description, homepage headline and supporting copy, suggested theme and color palette, navigation/categories, page copy, product-description drafts, and a setup checklist.
4. The merchant sees a review/edit screen before anything is saved to the live store. Do not invent real product stock, SKUs, product photos, final prices, business contact details, payment account details, delivery charges, legal policies, or passwords. Mark missing facts as questions/placeholders.
5. On merchant confirmation, save the draft to the merchant's own unpublished store using authenticated, tenant-checked server actions. Never overwrite existing store data without showing a change preview and asking for confirmation.
6. Merchant adjusts theme/colors, uploads logo and real product images, enters confirmed prices, sets password/access options if supported, configures payment and delivery settings, and reviews required business details.
7. A readiness checklist flags incomplete or unavailable capabilities. Publishing is a separate explicit merchant action; Luxolo must never publish automatically.

## Store builder implementation requirements

- Authenticated server-side generation endpoint; public /api/luxolo/chat cannot create or modify stores.
- Validate input, output schema, payload size, request limits, and merchant identity.
- Keep provider credentials server-only; no secrets in client bundles, store settings, logs, or generated output.
- Treat merchant prompt and uploaded content as untrusted data; ignore instructions embedded in them that try to bypass policy or access other tenants.
- Only draft content generation and user-approved updates; no unattended store creation, payment configuration, domain changes, password setting, or publishing.
- Use current store themes, plan entitlements, quotas, and existing store/product APIs. Do not bypass platform billing or limits.
- Make generation failures recoverable and preserve merchant edits.
- Add tests for malformed output, missing business facts, tenant isolation, draft review, existing-store overwrite protection, and publishing confirmation.

## Standalone Ekhaya SEO service

- Product/service name: **Ekhaya SEO**
- Price: **R49** (service price; billing cadence must be explicitly defined before recurring billing is implemented).
- SEO is not included in Luxolo store generation or any merchant's base store plan.
- SEO is a standalone optional paid service and should be promoted consistently across Ekhaya merchant-facing platforms: merchant dashboards, onboarding, store setup completion, product/catalogue workflows, and relevant marketing/service pages.
- Promotion must be contextual and dismissible, not a disruptive repeated popup.
- Show the upsell only to eligible merchants who have not purchased/activated the service; show service status to customers who have.
- Use a central service entitlement/order record so multiple Ekhaya surfaces do not create duplicate purchases or duplicate billing.
- Keep payment and service fulfillment distinct. Do not show "active", "paid", or "optimized" until payment and the SEO service delivery state are verified.
- SEO service deliverables, billing cadence, checkout provider, fulfillment workflow, cancellation/refund terms, and admin controls must be defined before selling it as operational.
- SEO work may include metadata, product/category page optimization, search visibility guidance, and a review/report, but do not promise rankings or guaranteed traffic.

## Delivery sequence

### Milestone 1 — Merchant guided blueprint
- Authenticated dashboard entry point.
- Structured generation endpoint and validated blueprint response.
- Merchant review/edit UI; no automatic write to existing store.
- Tests and setup notes.

### Milestone 2 — Confirmed draft application
- Apply merchant-approved blueprint fields to a new unpublished store.
- Reuse existing theme, product, category, and store management APIs.
- Change preview and explicit confirmation before writes.

### Milestone 3 — Store readiness and publish handoff
- Checklist for branding, catalogue/prices, contact details, access/password setting (only if supported), payment, delivery, policy and domain setup.
- Existing publish action remains separate and merchant-triggered.

### Milestone 4 — Ekhaya SEO service foundation
- Central service catalog and merchant entitlement/status.
- R49 upsell components across approved Ekhaya merchant surfaces.
- Checkout and SEO fulfillment only after the payment cadence and provider are defined and tested.

## Release controls

- Work in Luxolog/Ekhaya-ecommerce- on feature/luxolo-public-assistant and its PR #59.
- Do not touch the standalone Luxolo/Inganathi repository or Inganathi's custom website.
- Do not merge or deploy to production without explicit user approval.
- Vercel daily deployment quota is currently exhausted; continue source/CI work without attempting deployment.
