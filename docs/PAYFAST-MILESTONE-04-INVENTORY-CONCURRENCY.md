# PayFast Milestone 4 — Inventory Reservation and Concurrency

**Status: IN PROGRESS — SOURCE REVIEW COMPLETE; AUTOMATED CONCURRENCY EVIDENCE OUTSTANDING**  
**Reviewed head:** `ceb9a06526f5e91e9c859e06c551c513a3a1fb1e`

## Findings

- `place_storefront_order` locks published product rows, checks available quantities, creates the order and order items, and decrements tracked inventory within the same database transaction.
- The checkout-token wrapper calls the order RPC and inserts the hashed capability in the same transaction. A failed token insert therefore rolls back the order and inventory changes.
- The `record_order_stock_reservation` trigger records the already-deducted tracked quantity. It does not deduct stock a second time. Untracked products and products permitting backorders are not reserved.
- Reservations are unique per order item and constrained to positive quantities and the reserved/committed/released states.
- Successful payment commits existing reservations; it does not decrement inventory again.
- Failed/cancelled ITNs and stale-payment reconciliation release only rows still marked reserved. The guarded state transition prevents a second restoration.
- Payment ITN and stale-attempt expiry use transaction → order → reservation → product locking. The no-payment-attempt expiry branch locks the order and rechecks pending/succeeded attempts after acquiring that lock.
- The pending-payment insert trigger serializes payment initiation against expiry and rejects attempts against an order already marked failed.

## Remaining verification

The repository currently has no dedicated database/concurrency suite proving simultaneous last-unit purchases, rollback, duplicate ITNs, late ITNs, or payment-versus-expiry races. Source inspection and a clean migration reset are not substitutes for those tests.

## Acceptance

**Not passed.** No negative-stock or double-release behaviour was observed in source review, but automated isolated-database concurrency evidence is still required.
