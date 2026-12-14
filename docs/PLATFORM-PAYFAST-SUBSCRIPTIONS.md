# Platform PayFast subscription billing

Ekhaya Hub platform subscriptions use the platform's PayFast merchant account, independently of merchant storefront payment credentials.

## Preview configuration

Set these server-only Vercel environment variables for Preview (and later Production only after approval):

- `PAYFAST_MERCHANT_ID`
- `PAYFAST_MERCHANT_KEY` (Sensitive)
- `PAYFAST_PASSPHRASE` (Sensitive; may be empty only if the PayFast account has no passphrase)
- `PAYFAST_ENVIRONMENT=sandbox`

Do not use `NEXT_PUBLIC_` for any credential. Never reuse a merchant's store-specific credentials for platform billing.

## Flow

1. Authenticated merchant selects an active plan from `public.plans`.
2. Server creates a pending subscription and payment row using the server-side Supabase client.
3. Browser posts the signed form to PayFast Sandbox.
4. `/api/billing/payfast/itn` validates the signature, source IP for live notifications, PayFast server validation response, merchant ID, payment reference and amount.
5. A service-role-only database function atomically marks the payment successful and activates the subscription for one month.
6. Browser return/cancel URLs never activate a subscription.

## Important limitation

The initial implementation is a monthly one-off payment. It does not silently create a recurring debit mandate. Automated recurring billing requires PayFast recurring billing/tokenisation setup and a separate consent/mandate flow. Until then, users renew monthly by paying again.

## Migration

Apply `supabase/migrations/20261202100000_platform_payfast_subscriptions.sql` to the existing Hub Supabase project before testing the checkout route. Do not apply it to a new project.
