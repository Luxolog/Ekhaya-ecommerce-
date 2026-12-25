# Milestone 5 — Convert Foundation

## Delivered in integration branch
- Added authenticated native route `/dashboard/elevate/convert`.
- Uses Ekhaya Digital's existing server-side Supabase session and redirects signed-out visitors to `/login`.
- Reads the business profile scoped to the current authenticated user.
- Displays honest readiness states for offer/CTA, enquiry capture, and campaign delivery.
- Does not fabricate leads, campaigns, conversion rates, or customer activity.
- Documents tenant isolation, consent, server authorization, and external-send authorization as required before activation.

Commit: `290bdb364b1bebd014e0c3229c547347306a0e94`
Branch: `feature/elevate-native-integration-20261224`

## Not yet complete
- Offer and call-to-action builder with persisted templates.
- Secure tenant-scoped enquiry/lead capture and inbox.
- Consent/retention policy and server-side authorization tests.
- Email or messaging provider integration and authorized campaign delivery.
- Build/typecheck, route E2E, and staging deployment validation.
