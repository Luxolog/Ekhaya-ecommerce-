# Ekhaya Digital multi-tenant and merchant brand boundaries

## Platform vs tenant
- Ekhaya Digital is the multi-tenant SaaS platform, platform owner, signup, billing, admin, merchant dashboard, and support brand.
- Inganathi Driving Academy is one ordinary merchant tenant. It must not be hard-coded as the platform, default merchant, or platform identity.
- All tenant behavior (store resolution, merchant branding, dashboards, custom domains, orders, settings) is data-driven and isolated by tenant/account IDs. No Inganathi-specific routing, logo, title, URL, environment default, platform CTA, or platform homepage override.

## Domain and host separation
- Platform-owned hostnames show only Ekhaya Digital platform pages and brand.
- A merchant's registered custom domain resolves only to that merchant's published storefront. For example, inganathi.co.za resolves to the Inganathi tenant storefront, not the Ekhaya Digital marketing homepage or dashboard.
- Merchant custom domains must never become platform canonical URLs, platform links, or platform hostname defaults.
- A merchant visiting the platform dashboard should see Ekhaya Digital platform branding and tenant-specific controls; merchant branding belongs on their storefront and merchant-specific previews only.
- Storefront pages on custom domains should keep the merchant's own domain in the browser and render that tenant's configured brand, products and content.
- Platform navigation, auth callback, signup, billing and support must remain on configured platform domains, not redirect to a tenant domain.
- Domain resolution must be generic via verified domain-to-tenant mapping, never a hardcoded Inganathi hostname/slug exception. Reserved platform paths and platform hosts must bypass tenant rewrites.

## Acceptance gates
1. Ekhaya Digital platform homepage/dashboard/auth on platform host shows Ekhaya Digital only.
2. Inganathi custom domain shows Inganathi storefront only; no platform homepage mixed into merchant site.
3. Other tenant domain maps only to its own store; no cross-tenant data or branding.
4. Removing/unpublishing a domain/store mapping does not route it to Inganathi or any other default tenant.
5. Auth, password reset, email confirmation, billing, and merchant admin links use platform host.
6. Tests inspect title, logo, links, redirects, host routing and tenant isolation across platform host plus at least two merchant hosts.
7. No production DNS, Render service configuration, merge, or deployment without explicit approval.
