# Architecture

## Application
- Next.js App Router with TypeScript.
- Node.js server runtime for server actions, route handlers and webhook endpoints.
- Responsive merchant storefront and dashboard in one application, with tenant-aware routing.

## Backend
- Dedicated Supabase project: Postgres, Auth and Storage.
- Row Level Security is mandatory for tenant-owned data.
- Server-only service role access; never expose service-role credentials to browser code.

## Deployment
- Ekhaya Digital is hosted on Render only. Vercel is not an approved hosting or preview target.
- Changes must be built and validated on the designated Render staging service first.
- Do not promote, publish, deploy to production, or alter live merchant domains without Luxolo's explicit `APPROVE`.
- Keep the dedicated Supabase project, environment variables and deployment separate from Ekhaya Scents and Ekhaya Price Checker.

## Reuse strategy
Reuse reviewed patterns and components from existing Ekhaya Technologies work where appropriate: authentication flows, subscription/entitlement checks, billing records, payment integration patterns, notification queues, referral logic, audit events and admin UI. Rebuild tenant isolation and data access for this product; do not copy production credentials or couple the new platform to an existing production database.

## Email delivery boundaries

Ekhaya Hub has its own merchant email-delivery configuration, but it must not replace or alter Ekhaya Technologies' existing corporate email accounts. Platform notifications continue through the already-configured corporate sender/provider. Merchant storefront notifications use the merchant's own verified SMTP service and sender domain. These are separate message classes, credentials, queues/dispatch policies and audit trails.

Merchant SMTP credentials must be stored in a dedicated server-only encrypted table, not in `stores.settings`. Encryption uses a server-side application key that is never exposed to the client. All credential access and SMTP sends require server-side store membership checks. A merchant must verify their sending domain and successfully test the SMTP connection before merchant-branded delivery is enabled. If no verified SMTP configuration exists, do not silently fall back to an Ekhaya Technologies sender for merchant-branded messages.

The current order-placement migration queues customer and merchant email notifications. A queue row is not delivery: a server-side dispatcher, SMTP integration, retry policy, delivery state and end-to-end tests are required before email delivery can be called operational.

## Initial environment variables
See `.env.example`. Add the new Supabase project's values only after that project has been created.
