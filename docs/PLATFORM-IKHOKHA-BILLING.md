# Platform iKhokha billing

This integration adds iKhokha iK Pay payment links to Ekhaya Hub platform subscriptions. It is separate from merchant storefront payment credentials.

## Server-only Vercel environment variables

- `IKHOKHA_APP_ID`
- `IKHOKHA_APP_SECRET` (Sensitive)

Never expose the application secret through a `NEXT_PUBLIC_` variable or commit it to Git.

## Flow

1. A signed-in merchant chooses a paid Hub plan.
2. Hub creates a pending subscription and payment record in the existing Supabase project.
3. Hub creates an iK Pay payment link using HMAC-SHA256 request signing.
4. The customer completes payment on iKhokha's hosted checkout.
5. The callback signature and transaction are verified before a service-role-only database function activates the subscription.
6. Browser return URLs never grant paid access.

## Recurring billing limitation

The published iK Pay API integration guide documents live payment links, callbacks and payment-status lookup. It does not document a customer subscription mandate or automatic recurring card collection API. Therefore iKhokha is implemented as an additional payment method for an initial monthly period/manual renewal; automatic recurring collection is not enabled until iKhokha confirms and supplies a supported recurring API for this merchant account.

## Official API reference

https://developer.ikhokha.com/overview
