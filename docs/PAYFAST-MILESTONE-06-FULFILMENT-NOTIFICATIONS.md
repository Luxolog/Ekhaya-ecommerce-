# PayFast Milestone 6 — Fulfilment, Notifications and Reconciliation

**Status: IN PROGRESS — OUTBOX AND RECOVERY HARDENING IMPLEMENTED; DELIVERY TESTS OUTSTANDING**

## Findings

- A transition of an order to paid creates a deduplicated `payment_confirmed` outbox event in the same database transaction.
- The paid-event dispatcher locks pending events with `FOR UPDATE SKIP LOCKED`, verifies the order is paid, and queues customer and merchant notifications with stable deduplication keys.
- The event is marked completed in the same database transaction as notification queue insertion. Repeated dispatch does not create duplicate queue rows.
- The notification worker claims queued rows conditionally, increments attempts and applies bounded retry/backoff. SMTP delivery failure does not reverse payment.
- The worker previously had no lease recovery for a process terminated after changing a row to processing. Added migration `20261206150000_notification_processing_leases.sql` and recovery logic to requeue stale processing rows or mark exhausted rows failed. Legacy processing rows with a null lease timestamp are also eligible for recovery.
- The reconciliation endpoint authenticates with `CRON_SECRET`, runs reservation expiry and paid-event dispatch, and returns generic errors. It is not scheduled or activated.

## Delivery limitation

Email delivery is at-least-once. If the SMTP provider accepts a message and the worker terminates before recording the successful response, a recovered job may send a duplicate. SMTP does not provide an atomic transaction with the database. The lease prevents permanent queue stranding; it does not guarantee exactly-once external email delivery.

## Acceptance

**Not passed.** Database/worker tests, recovery tests and operational scheduling approval remain outstanding. No hosted cron schedule was configured.
