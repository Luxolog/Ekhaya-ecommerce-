# Ekhaya Digital

**Your business deserves a home. Build. Grow. Thrive.**

Ekhaya Digital is a multi-merchant commerce platform for South African businesses. Merchants onboard independently, manage their own products and orders, and operate their own branded storefronts within a shared platform foundation.

## Platform principles
- Ekhaya Digital is the platform; individual merchants are tenants, not separate platform instances.
- Merchant accounts, storefronts, products, orders, settings and customer data must remain tenant-isolated.
- Inganathi Driving Academy is the first merchant/pilot used to validate the platform, not the platform's scope.
- Merchants on Ekhaya Digital receive the agreed basic Elevate capabilities. Independent sites and stores can onboard separately for full Elevate subscriptions.
- Payment, domain and publishing capabilities must be merchant-scoped and respect each merchant's plan and configuration.
- Never use a single-merchant shortcut that makes one merchant's branding, domain or data the platform default.

## Stack
- Next.js App Router + TypeScript
- Node.js runtime
- Supabase (Postgres, Auth, Storage and Row Level Security)
- Render hosting and staging validation

## Local development
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and configure the required Supabase URL and publishable key.
4. Run `npm run dev`.
5. Run `npm run typecheck` and `npm run build` before proposing a staging update.

## Deployment and safety
- Ekhaya Digital deploys on Render only. Do not deploy or create previews on Vercel.
- Validate changes on the designated Render staging service first.
- Do not promote, publish or modify production/live services without Luxolo's explicit `APPROVE`.
- Do not reuse production database credentials or secrets in local or staging environments.

## Pilot completion
Pilot readiness requires end-to-end validation of merchant onboarding, tenant isolation, independent storefronts and dashboards, product and order workflows, payment/fulfilment configuration, domain routing, and agreed basic Elevate integration. A successful build alone is not proof of pilot readiness.
