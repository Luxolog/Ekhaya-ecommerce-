# Ekhaya Digital

**Your business deserves a digital home. Build. Grow. Thrive.**

Ekhaya Digital is a multi-tenant business platform that helps South African entrepreneurs and small businesses build an online presence, launch branded stores and custom-designed websites, manage operations and grow. The existing Inganathi Driving Academy custom storefront must be preserved as the first live site in the platform.

## Product direction
- Subscription plans: R50, R100 and R199 per month.
- Each merchant manages their own store, products, orders, customers and branding.
- Merchants connect their own payment gateway accounts; Ekhaya does not pool merchant payments.
- Custom domains are connected by merchants who register and own those domains.
- Domain and professional email features are available on the R100 and R199 plans.
- Plan limits and entitlements are configurable by platform administrators.
- Support both standard storefronts and custom-designed business websites without breaking existing merchant sites.

## Brand
- Parent company: Ekhaya Technologies.
- Product brand: Ekhaya Digital.
- Primary colours: Ekhaya Navy #001830 and Ekhaya Blue #00A8E8.
- Tagline: Your business deserves a digital home.
- Supporting slogan: Build. Grow. Thrive.

## Stack
- Next.js App Router + TypeScript
- Node.js runtime
- Supabase (Postgres, Auth, Storage and Row Level Security)
- Existing deployment setup; no deployment or DNS changes as part of this rebrand branch.

## Local development
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and add the intended project's Supabase URL and publishable key.
4. Run `npm run dev`.

## Important
Preserve the existing Inganathi custom-designed storefront and current merchant data. Reuse proven patterns from Ekhaya Technologies projects, not their production database or secrets. No production migration, merge, DNS edit or deployment without explicit approval.
