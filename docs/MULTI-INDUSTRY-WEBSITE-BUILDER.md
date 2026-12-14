# Ekhaya Hub — Multi-industry websites

## Business formats
During onboarding, a merchant chooses one of three workspace formats:
- **Business website:** a professional public website for a company, portfolio or organisation.
- **Service business website:** a website for service providers, with service listings and direct contact actions.
- **Online store:** the existing ecommerce experience with catalogue, cart, checkout, orders and delivery.

The business format is stored on the merchant's store record. Existing stores default to `store`, preserving the current ecommerce workflow.

## Industry selection
Onboarding captures an industry category to guide the merchant workspace and future industry-specific templates:
general business, professional services, construction and trades, beauty and wellness, education and training, driving school, insurance and finance, health and wellness, hospitality and tourism, retail, and non-profit/community.

## Website builder MVP
The first website-builder milestone includes:
- Homepage headline and introduction.
- About section with editable heading and body.
- Services or offerings, one per line.
- Business contact actions using the merchant's configured email, phone and WhatsApp details.
- Existing branding, theme, domain and SEO settings.
- Public website at the existing `/s/{slug}` route.
- A website-specific publishing checklist that does not require products, delivery settings, EFT details or a payment gateway.

Website content is stored in a dedicated `website_content` JSONB column. Only this explicitly public content, site type and industry are exposed through the published storefront view. Private merchant settings are not exposed.

## Security and publishing
- Website content writes require an authenticated store owner.
- Content fields have server-side length limits.
- Publishing requires a verified account, active subscription, business name and description, homepage headline/introduction, and at least one public contact channel.
- Ecommerce stores retain their existing product, delivery and payment readiness checks.
- No production deployment or production migration is authorised by this milestone until the owner explicitly approves the exact release.

## Follow-on work
The MVP is a clean one-page business website builder. Separate follow-on milestones are required for drag-and-drop multi-page editing, contact-form enquiry capture and management, appointment booking, industry-specific workflows, and richer media/gallery sections. Do not advertise those as implemented until they are built and tested.
