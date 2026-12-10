# Platform Paystack recurring billing

Paystack is the intended automatic monthly subscription provider for Ekhaya Hub. It is separate from merchant storefront payment credentials.

## Server-only configuration

Configure this server-side environment variable for the relevant environment:

- `PAYSTACK_SECRET_KEY` (sensitive; test key for sandbox, live key only after explicit production approval)

Never use a `NEXT_PUBLIC_` variable for the secret key and never commit credentials to Git.

## Webhook configuration

Register this HTTPS webhook URL in the matching Paystack environment:

- `https://hub.ekhayatech.co.za/api/billing/paystack/webhook`

Subscribe to these events:

- `charge.success`
- `subscription.create`
- `invoice.payment_failed`
- `invoice.update`
- `subscription.not_renew`
- `subscription.disable`

The webhook verifies `x-paystack-signature` against the raw request body using HMAC-SHA512. Events are deduplicated by a SHA-256 payload hash. Failed event processing can be retried; processed events are idempotent.

## Flow

1. An authenticated merchant selects a paid Hub plan.
2. Hub creates or reuses the corresponding monthly Paystack plan in ZAR and stores separate test-mode and live-mode plan codes on the Hub plan row. A test plan code is never reused with a live secret key.
3. Hub creates a pending subscription and payment reference.
4. Hub initializes a Paystack transaction with the provider plan code and a unique reference.
5. The browser returns to the callback route, which independently verifies the transaction with Paystack before activating access.
6. The signed webhook also verifies successful charges and processes recurring renewals, failed invoices and cancellation events.
7. A recurring charge extends the current subscription period. Failed invoices mark the subscription as `past_due`.
8. The billing dashboard provides a Paystack-hosted management link for updating payment details or managing renewal.

## Important provider limitations and dependencies

- The Paystack merchant account must be approved for the required products and recurring billing before live use.
- Use Paystack test credentials and test-mode webhook configuration for acceptance testing.
- Paystack documents card subscriptions and direct debit for Nigeria; this integration requests card checkout for ZAR billing.
- Paystack documents that subscription charges are not automatically retried after a failed charge. Hub marks the subscription `past_due` and provides the hosted management link; the merchant may need to update their payment method and start a new subscription.
- Do not activate live billing until the account approval, webhook delivery and sandbox acceptance tests are complete.

## Related database migration

`supabase/migrations/20261210120000_paystack_recurring_subscriptions.sql`

These migrations add environment-specific Paystack plan references, webhook event idempotency storage and service-role-only confirmation functions.
