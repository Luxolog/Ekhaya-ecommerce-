# Elevate Capability Inventory — Milestone 2

Audit date: 2026-12-24
Repositories: `Luxolog/ekhaya-elevate` and `Luxolog/ekhaya-ecommerce-`
Integration branch: `feature/elevate-native-integration-20261224`

## Confirmed customer-facing capabilities in Elevate source
The Elevate public homepage (`src/app/page.tsx`) explicitly advertises these six modules:

| Capability | Current advertised purpose | Proposed native Digital area | Implementation status from audit |
|---|---|---|---|
| Visibility audit | Assess business discoverability across web | Discover | Homepage describes module; functional workspace implementation/data flow not yet traced |
| Brand studio / positioning | Business positioning, descriptions, search-friendly messaging | Discover / Convert | Homepage description only; component/action inventory pending |
| SEO optimiser | Keywords, page titles, meta descriptions, content structure | Discover / Convert | Homepage description only; component/action inventory pending |
| Google visibility | Optional Google Business Profile improvement | Grow | Homepage says optional connection; integration/API/auth flow not verified |
| Content studio | Social posts, bios, promotional content | Convert / Grow | Homepage description only; component/action inventory pending |
| Performance insights | Activity and connected-platform insights | Insights | Homepage description only; data sources and analytics implementation pending |

The homepage also describes a business profile setup, visibility-gap review, prioritised action plan, user approval before improvements go live, and a 14-day trial/pricing journey. These are advertised workflows, not verified completed features.

## Integration constraints
- Digital's authenticated dashboard is the customer entry point.
- Elevate modules should be native dashboard pages/components, using Digital's existing authenticated Supabase server client.
- Use Digital user identity and server-derived store memberships/ownership. Do not trust client-supplied tenant/store IDs.
- Keep merchant data separated by tenant and preserve platform-wide multi-merchant behavior.
- Keep Google or publishing actions optional and require explicit user approval.
- Do not copy Elevate's separate signup/login/bridge journey into Digital.

## Milestone 2 result
**Capability map documented; implementation-level inventory remains open.**

The Elevate homepage confirms module names and high-level promises, but the current source audit has not yet verified corresponding authenticated workspace pages, server actions, schema, or provider connections. Do not represent those modules as fully implemented or ready to port until those artifacts are located and inspected.

## Required next work
1. Enumerate the Elevate repository's actual source tree and routes using GitHub repository tree/API or local checkout.
2. Locate authenticated workspace pages, shared components, server actions, DB schema/migrations, and external integrations.
3. Classify each capability as implemented, partial, mock/demo, or landing-page-only.
4. Produce a file-level migration map to Digital before implementation.
