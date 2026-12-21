# Ekhaya Pay — Paystack Connect Standard Flow

## Goal
Enable Ekhaya Digital merchants who do not already have a payment gateway to accept online payments through Ekhaya Pay, with Paystack managing sub-merchant onboarding/KYC, payment processing, disputes, and settlement.

## Chosen integration model
Use Paystack Connect **Standard flow** only:
- Paystack directly onboards and verifies each sub-merchant.
- Each merchant bears transaction risk and receives settlement into its own verified bank account.
- Ekhaya Pay stores the merchant's Paystack Connect account ID and onboarding status.
- Ekhaya Pay initializes customer transactions using the linked Connect account and redirects customers to Paystack-hosted checkout.
- Ekhaya Pay records payment state from verified Paystack webhooks and server-side transaction verification.
- Do not collect or store merchant bank-account credentials in Ekhaya Pay.
- Do not hold, pool, or manually pay out merchant funds.
- Do not implement Express flow or platform-led merchant KYC without a separate approved scope.

## Merchant journey
1. Merchant opens Ekhaya Digital dashboard → Payments → Set up Ekhaya Pay.
2. Ekhaya creates a pending Paystack Connect sub-merchant account through a server-only API call.
3. Ekhaya stores the returned Connect account ID and onboarding URL/status against the authenticated tenant.
4. Merchant follows Paystack's hosted setup/onboarding link and completes Paystack's required verification.
5. Ekhaya checks status server-side; merchant payment capability remains disabled until Paystack confirms connected/approved status.
6. Merchant enables Ekhaya Pay checkout for their store.
7. Customer checks out; Ekhaya server initializes transaction using the merchant's Connect account, then redirects to Paystack checkout.
8. Paystack webhook is signature-verified, event/reference is idempotently recorded, and transaction is verified server-side before marking an order paid.
9. Merchant sees status, reference, amount, fees when available, and reconciliation detail in dashboard. Settlement is handled by Paystack directly.

## Required implementation gates
- Confirm Paystack Connect is enabled/available for Ekhaya's South African platform account and ZAR merchant accounts before production use. Public Connect docs describe the flow but do not establish this account's eligibility.
- Use secret key only in server-side runtime; never expose it to browser/client.
- Verify webhook signature, transaction reference, currency, amount, merchant tenant/account mapping, and successful transaction status.
- Add idempotency and audit logs; never trust checkout redirect/query parameters as proof of payment.
- Enforce tenant-scoped RLS and prevent merchants from viewing another merchant's transactions or Connect account identifiers/secrets.
- Keep test and live credentials separate; no live payments until explicit production approval and Paystack account enablement.
- Handle pending, onboarding-required, rejected, disabled, paid, failed, refunded, and disputed states.
- Avoid claims that Ekhaya Pay itself is a licensed payment processor; Paystack is the payment processor in this design.

## Initial MVP scope
- Merchant payment setup/status page.
- Connect onboarding link generation and status synchronization.
- Server-side payment initialization / hosted checkout.
- Signed webhook endpoint and server-side transaction verification.
- Tenant-scoped payment transaction history and order payment status.
- Admin troubleshooting view with safe status/reference fields, no secrets.
- Automated tests for tenant isolation, forged webhook rejection, duplicate webhook handling, amount/currency mismatch, and status transitions.

## Not in MVP
- Express Connect flow or platform liability for merchant fraud/chargebacks.
- Ekhaya holding or distributing merchant funds.
- Merchant bank-account collection by Ekhaya.
- Multi-gateway routing, wallet, stored balances, card vaulting, lending, or payout initiation.
- Platform fee/split monetization until Paystack confirms commercial terms and South African availability.

## Technical assumptions to verify against repository
- Next.js App Router + TypeScript.
- Supabase Auth/Postgres/RLS.
- Ekhaya Digital's existing tenant/store identity and orders should be reused; do not create a parallel identity or duplicate order/payment system.
- Deploy only to Render when deployment is later approved.
