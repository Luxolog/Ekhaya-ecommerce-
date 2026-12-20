# Ekhaya Scents — Hub Product Mapping & Source Fragrance Data

**Branch:** `feat/ekhaya-scents-merchant-parity-audit`  
**Status:** Source-derived mapping only. No product records imported, no prices approved, and no live data changed.

## Source fragrance profiles

These six fragrance profiles are transcribed from `app.js` in `Luxolog/ekhaya-scents-store` (main). Treat the copy and notes as brand source content; merchant should review before catalogue publishing.

| Product | Meaning / source tagline | Description | Top notes | Heart notes | Base notes |
|---|---|---|---|---|---|
| ISIBINDI | The Scent of Courage | A confident, refined fragrance with a fresh opening, a warm aromatic heart and a smooth woody finish. | Pineapple, bergamot, blackcurrant | Birch, jasmine, rose | Musk, oakmoss, amber, vanilla |
| UMOYA | The Scent of Spirit | Fresh, powerful and unmistakably masculine, balancing bright citrus with aromatic spice and a deep amber-woody dry-down. | Bergamot, lemon, pepper | Lavender, geranium, patchouli | Ambroxan, cedar, vetiver |
| AMANDLA | The Scent of Strength | An energetic aquatic-woody profile that opens fresh and vibrant before settling into a warm, confident base. | Grapefruit, mandarin, marine accords | Bay leaf, jasmine | Guaiac wood, patchouli, ambergris |
| ULONWABO | The Scent of Happiness | A luminous gourmand floral built around soft florals, sweet praline and a warm vanilla-patchouli finish. | Pear, blackcurrant | Iris, jasmine, orange blossom | Praline, vanilla, patchouli, tonka bean |
| UBULUMKO | The Scent of Wisdom | A seductive, sophisticated fragrance where rich coffee and white florals meet a smooth, sweet vanilla base. | Pink pepper, orange blossom | Coffee, jasmine, bitter almond | Vanilla, patchouli, cedar |
| UBUNONO | The Scent of Elegance | A polished floral-gourmand composition with creamy almond, white florals and a warm tonka-cacao finish. | Almond, coffee, bergamot | Tuberose, jasmine, orange blossom | Tonka bean, cacao, vanilla, sandalwood |

## Current source catalogue reconciliation (not approval)

The source has two catalogue snapshots that do not agree:

- `app.js` renders 9 entries: six perfumes, two Reed Diffuser entries with different IDs but identical name/details/image, and one car perfume.
- `products.json` lists 10 entries: six perfumes, car perfume, reed diffuser, linen spray, and a bundle.
- `app.js` price display: perfumes R285 regular / R249 sale; reed diffuser R349 / R299; car perfume R65 / R50.
- `products.json` snapshot: perfumes R285; car perfume R65; reed diffuser R299; linen spray R149; bundle R512.50.
- Cart logic separately applies R430 for each pair of eligible Origin perfumes, with any odd remaining perfume at R249. This is a cart promotion, not the same thing as the listed bundle.

## Hub product representation

Hub's public product record currently exposes name, category, product type, description, price and compare-at price, with product imagery stored separately. It does not yet expose first-class top/heart/base fragrance-note fields or a Scents-specific search/category control.

Until a structured product-detail extension and merchant editor exist, the source profile should not be flattened into hidden conventions or presented as already migrated. This document is a source-backed mapping for later implementation and owner approval.

## Required merchant decisions before import

1. Confirm current SKU list and remove/resolve duplicate Reed Diffuser entries.
2. Confirm whether Linen Spray and Bundle are currently offered and provide final images/variants.
3. Approve current selling prices, compare-at prices and bundle vs automatic R430 duo promotion.
4. Confirm current shipping/collection methods and rates.
5. Confirm reseller eligibility and server-side price tiers before enabling reseller checkout.
6. Approve catalogue import only after Hub product-detail and pricing behavior is acceptance-tested.

No live catalogue import, production deployment, payment setup, domain cutover, or merge is authorized by this mapping.
