# Website-only merchant mode — readiness gate

## Current audited behavior (2026-12-23)

- Store creation currently asks for name, slug and optional description; it does not ask whether the merchant wants a website or an online store.
- The general storefront header links to Collections and Cart for non-driving themes.
- General product detail pages expose Add to Cart.
- The cart and checkout routes load for any existing store slug.
- Driving-school theme is an enquiry-first special case, not a reusable website-only mode for other industries.

## Required platform behavior

Merchant-selectable commerce mode must be stored per tenant and enforced server-side:

- `website`: public website/catalogue, service or product pages, contact/enquiry actions and custom-domain publishing. No cart, checkout, payment setup requirement, shipping configuration requirement, or order placement.
- `online_store`: website plus catalogue, cart, checkout, order management, optional delivery/collection, and supported payment methods.
- Existing merchants retain their current mode and storefront behavior during migration; no forced conversion.
- Merchant can switch from website to online store later without recreating content, theme, domain, customers or catalogue.
- Website mode must be available to every industry/theme, not hardcoded to driving-school.

## Acceptance checks before calling platform ready

1. New merchant onboarding chooses Website or Online Store; default and compatibility behavior are explicit.
2. Dashboard labels, navigation and setup checklist match selected mode.
3. Website mode public header and product/service detail pages never show cart or add-to-cart controls.
4. Direct visits to website-mode cart and checkout routes return not-found/disabled state.
5. Database order-placement RPC rejects website-mode orders regardless of client manipulation.
6. Website-only merchants can publish a domain and manage pages/catalogue/contact details without configuring payment or shipping.
7. Online-store mode retains existing cart, checkout, shipping, payment and order flows.
8. Switching modes preserves data and is covered by migration, authorization and regression tests.
9. Validate multi-tenant isolation: one merchant's mode cannot affect another merchant's storefront.
10. Run typecheck, build, SQL migration smoke tests and route-level tests on this isolated PR branch; no live deployment as part of validation.

This document records the audited gap and the release criteria. It is not a claim that website-only mode has been implemented.
