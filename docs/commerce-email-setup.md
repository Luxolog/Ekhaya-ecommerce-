# Ekhaya Hub transactional email setup

The order database now queues transactional messages and creates an invoice snapshot when an order becomes paid. The Edge Function in `supabase/functions/process-commerce-notifications/index.ts` delivers queued email through Resend.

## Required Supabase Edge Function secrets

Set these in Supabase Dashboard → Edge Functions → Secrets:

- `RESEND_API_KEY`: API key from the Ekhaya Hub Resend account.
- `EMAIL_FROM`: verified sender, for example `Ekhaya Hub <orders@ekhayatech.co.za>` only after the domain is verified in Resend.
- `CRON_SECRET`: a long, random secret used by the scheduled caller.

Supabase supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions.

## Deploy and schedule

Deploy the function with JWT verification disabled because it authenticates the caller using `x-cron-secret`. Do not expose the cron secret in browser code.

Invoke it with POST to:
`https://rlylfwvxxdxzmicxjbiy.supabase.co/functions/v1/process-commerce-notifications`

Header:
`x-cron-secret: <CRON_SECRET>`

Schedule the endpoint every minute using a trusted scheduler after setting the secrets. The worker processes up to 20 queued messages per run and uses idempotent queue claims with retry backoff.

## Current boundaries

- Transactional order received, payment confirmation, and order status update emails are supported by the worker.
- Marketing campaigns must use a separate consent-aware workflow; this worker does not send promotional messages.
- Invoice records are created on successful payment and preserve seller, customer, and line-item snapshots. A customer-facing PDF download/attachment and merchant invoice management screen are a separate next implementation step.
- Checkout and payment gateway callbacks must update `orders.payment_status` to `paid` only after a verified provider callback. Never mark an order paid from a browser request.
