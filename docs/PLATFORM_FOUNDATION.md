# Ekhaya Digital Platform Foundation

## Canonical product and codebase
- Product: **Ekhaya Digital** — the active multi-tenant merchant platform.
- Canonical application repository: **Luxolog/Ekhaya-ecommerce-**.
- This repository is the home of newly developed, reviewed, and explicitly approved platform work.
- Merchants can create and manage their own separate business websites/storefronts and workspaces.

## Legacy platform
- **Ekhaya Hub** refers to the old, superseded platform implementation.
- Treat old Hub deployments and code as legacy to retire, not as the active product or a source of truth for new development.
- Do not import, merge, deploy, or route Ekhaya Digital traffic into the old Hub project.
- Legacy infrastructure/domains should only be removed or reassigned after inventory and explicit confirmation, to avoid deleting data or disrupting domains still in use.

## Tenant boundaries
- A merchant/store is a tenant. Every tenant-specific read, write, upload, order, customer record, domain, and management action must be scoped to the authenticated user and their authorized store membership.
- The dashboard must show all stores the current user owns or is authorized to manage; it must not filter the platform to Inganathi alone.
- Store creation remains available through the platform's approved authenticated creation flow.
- Never create a duplicate Inganathi merchant as a shortcut to reconnecting its existing site.

## Inganathi Driving Academy
- Inganathi is an existing merchant and an important first onboarding/pilot, not the platform itself.
- Preserve its original merchant ID, products, branding, website/site type, published state, and domain record when connecting or restoring its workspace.
- Changes to Inganathi must use its verified existing record; no replacement placeholder or destructive migration.

## Environments and deployment safety
- Keep development, preview/staging, and production distinct.
- Use the intended Ekhaya Digital database/project configuration only; do not silently point the app at old Hub infrastructure or another project's database.
- No production deployment, DNS change, domain reassignment, data migration, or deletion of legacy infrastructure without explicit user approval.
- Before production release, test tenant isolation, store creation, owner/member permissions, merchant editing, storefront rendering, product/catalogue access, and domain mapping.

## Immediate foundation corrections
- Restore the dashboard to list all stores the authenticated user owns or is a member of.
- Brand the merchant creation flow as Ekhaya Digital, not Ekhaya Hub.
- Keep the existing multi-tenant database access pattern and authenticated store creation RPC; verify server-side authorization and database RLS before calling the platform production-ready.
