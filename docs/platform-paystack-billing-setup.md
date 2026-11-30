# Ekhaya Hub platform Paystack billing

This integration is for Ekhaya Technologies platform revenue only. Merchant storefront payments continue to use each merchant's own payment provider connection.

## Environment variables

Configure these only in the Vercel **Preview** environment first:

- `NEXT_PUBLIC_APP_URL=https://hub.ekhayatech.co.za`
- `NEXT_PUBLIC_SUPABASE_URL` (already configured)
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (already configured)
- `SUPABASE_SERVICE_ROLE_KEY` (server-only; never expose to browser)
- `PAYSTACK_SECRET_KEY` (Paystack test secret key for initial testing)
- `PAYSTACK_WEBHOOK_SECRET` (Paystack test webhook signing secret, when generated)

Never commit any key or add it to a `NEXT_PUBLIC_*` variable.

## Paystack dashboard

Set the test webhook URL to:

`https://<preview-host>/api/billing/paystack/webhook`

For an initial preview test, use the current Vercel Preview hostname. When the integration is ready for production, configure the production webhook URL separately in Paystack Live mode.

## Current billing behavior

- Plan code and amount are loaded from the active `public.plans` row on the server.
- Amounts are charged in ZAR cents.
- A unique billing reference is stored before redirecting to Paystack.
- The callback does not trust browser parameters; it calls Paystack's Verify Transaction API and checks reference, amount, currency, user and plan metadata.
- The signed `charge.success` webhook repeats server-side verification and activates the latest platform subscription record.
- A successful payment grants a 30-day period.

## Important limitation

This first release performs a one-off 30-day payment. It does **not** yet create a Paystack recurring subscription or automatically retry a failed renewal. Recurring plan creation, cancellation, renewal and failed-invoice recovery must be added and tested before describing plans as automatically renewing.

## Deployment

Keep this work on `feat/platform-paystack-billing` and test on a Vercel Preview deployment. Do not merge or deploy to production until test-mode checkout and webhook verification have passed.
