# Ekhaya Scents — Hub Promotion & Reseller Pricing Implementation Gate

**Repository:** Luxolog/Ekhaya-ecommerce-
**Branch:** feat/ekhaya-scents-hub-merchant-integration
**Status:** Architecture/acceptance gate; no discount is active and no live data changed.

## Current Hub checkout facts

- Public checkout stores a browser cart for presentation, then calls the Supabase `place_storefront_order` RPC with product IDs and quantities.
- The current SQL order RPC locks published store products and calculates subtotal from the database product price. This is the authoritative price path.
- Store shipping rules are calculated server-side by the current RPC and persisted to order totals.
- PayFast start reads the persisted order grand total, so any discount must be committed to the order before payment starts.
- The checkout UI currently shows cart item prices and subtotal from local cart state. It must not be treated as authoritative.
- Hub does not yet expose a verified Scents reseller identity/tier entitlement lifecycle in the reviewed checkout flow.

## Required implementation contract

1. Merchant promotion configuration is store-scoped and saved through owner/platform-admin authorization. Public store settings must not expose private eligibility or admin-only controls.
2. Promotion enablement is explicit, validated and defaults off. Rules require a stable rule identifier, effective dates, eligible product/category mapping, quantity conditions, currency-safe amount/discount values and a clear stacking policy.
3. The order-placement database function resolves eligible products and current prices under row locks, evaluates the promotion itself, clamps discounts to the eligible subtotal, and writes discount total, final grand total and discounted order-item snapshots atomically.
4. The client may submit a promotion code or reseller account reference as an intent only. It may never submit a trusted discount, reseller price, role, eligibility flag or final total.
5. PayFast must continue to use the saved order grand total; do not create a payment transaction from browser-calculated totals.
6. Reseller price tiers require a persisted merchant-approved reseller relationship, secure authentication/authorization and server-side quantity-tier rules. The legacy source localStorage flag is not a credential and must not be reused.
7. Audit all promotion/reseller approval, activation, revocation and order application events without logging secrets or unnecessary customer data.
8. If reseller authentication and account lifecycle cannot be safely established within existing Hub identity, implement automatic consumer promotions first and leave reseller pricing disabled with a clear dashboard status.

## Scents-specific source facts — not approval

- The source app offers R430 for each pair of eligible Origin perfumes and R249 for an odd remaining eligible perfume; source regular price is R285.
- Other product snapshots disagree on product set and pricing. These numbers are source observations only, not a final merchant-approved price book.
- No promotion may be activated or used for live Scents orders until the owner confirms SKU/product eligibility, price basis, exclusions and stacking behavior.

## Acceptance matrix

| Case | Expected result |
|---|---|
| No promotion configured | Existing database product prices and shipping total; discount = 0 |
| Client sends arbitrary discount/price | Ignored or rejected; database price remains authoritative |
| Promotion inactive / outside dates | No discount |
| Eligible pair quantity | Rule-derived discount stored on order and line snapshots |
| Odd eligible quantity | Correct remaining-item treatment; no client arithmetic |
| Ineligible product mixed in cart | Discount applies only to configured eligible products |
| Cross-store product ID | Rejected; no order/stock change |
| Quantity invalid or insufficient stock | Entire order transaction fails atomically |
| Reseller flag spoofed in local storage | No reseller price or eligibility granted |
| Unapproved / revoked reseller | Standard consumer price |
| Approved reseller meeting tier quantity | Server-calculated approved tier; persisted in order |
| Refund/cancel or repeated payment callback | Discount/order/payment state remains consistent; no duplicate effect |
| PayFast start | Amount matches persisted order grand total including discount and shipping |
| Merchant edits or revokes a rule | Future orders use updated rule; existing order snapshots remain unchanged |

## Next code execution sequence

1. Add a store-scoped promotion rule model and owner/admin validation API, default disabled.
2. Extend the authoritative order RPC to evaluate configured automatic promotions and persist discount/line snapshots atomically; preserve existing shipping and stock behavior.
3. Add checkout display of server-validated promotion preview only; final order RPC remains authoritative.
4. Add promotion configuration UI and tests for rule boundaries, store isolation, stacking and totals.
5. Audit existing Hub identity/account model for reseller approval. Implement only if authorization can be secured without trusting client state.
6. Add sandbox acceptance tests; verify PayFast order amount reads persisted total.
7. Keep Scents rules inactive pending explicit merchant price/SKU approval.

No migration is applied to a live Supabase project. No catalogue import, payment credential setup, merge, production deployment, domain change or live store activation is authorized without explicit APPROVE.
