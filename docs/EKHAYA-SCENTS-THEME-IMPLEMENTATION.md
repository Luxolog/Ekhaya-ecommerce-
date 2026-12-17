# Ekhaya Scents storefront theme implementation notes

This commit adds a store-scoped premium Scents / Origin visual preset to Hub's existing shared storefront.

## Added
- New Business-tier theme ID `scents` in `src/lib/store-themes.ts`.
- Storefront headline, description, CTA and eyebrow based on Ekhaya Scents' “The Scent of Origin” identity.
- `data-brand="ekhaya-scents"` only when a store selects the Scents theme; no other merchant is styled by these rules.
- Scents-specific black / warm gold visual treatment for the shared storefront header, hero, collection cards, product cards, categories, prices and footer.
- Hero art text for the Scents theme while retaining existing theme-specific hero copy for other industries.

## Existing shared commerce remains in place
- Store and catalogue data still load through Hub's current store/product/collection/image queries.
- Product cards still route into Hub's public product detail and shared cart flow.
- Checkout, payment, order management, merchant dashboard, and tenant authorization were not duplicated or changed in this theme task.

## Setup / test requirements
- Select `scents` theme for the Ekhaya Scents merchant record in an isolated development/test environment.
- Configure merchant logo, store description, appearance headline, accent/background/text and collection records.
- Verify published storefront visual and mobile responsive behavior.
- This is a theme foundation, not complete source-site parity. Campaign image sections, scent note modal/details, search/filter, special bundle promotion, reseller, rewards, newsletter, and policy/SEO pages remain to be mapped or implemented.
- No production store record was edited, no payment credentials were copied, and no deployment or merge was performed.
