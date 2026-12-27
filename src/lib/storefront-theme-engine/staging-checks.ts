/**
 * Staging verification checklist for the rebuilt theme engine.
 * This file deliberately does not change existing storefront routing or data.
 */
export const THEME_ENGINE_STAGING_CHECKS = [
  "Registry rejects duplicate theme IDs at initialization",
  "Theme definitions validate required navigation, hero section and palette",
  "Fragrance editorial layout uses its own page structure and navigation",
  "Driving academy layout presents course/enrolment-first content",
  "Department market layout presents department and offer-led browsing",
  "Merchant store data and product/collection links remain supplied by existing platform",
  "Theme selection and preview can be tested without publishing",
  "No production domain, database record or live service is modified",
] as const;
