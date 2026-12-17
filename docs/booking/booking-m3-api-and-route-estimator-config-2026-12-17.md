# Booking route estimator configuration

The booking API is server-side and never accepts driving minutes, provider name, or route reference from a browser request.

## Required secrets/configuration
- `SUPABASE_SECRET_KEY`: existing server-only Supabase secret key; never expose it with a `NEXT_PUBLIC_` prefix.
- `BOOKING_ROUTE_ESTIMATOR_URL`: HTTPS endpoint for the trusted route-estimator adapter.
- `BOOKING_ROUTE_ESTIMATOR_TOKEN`: server-only bearer credential for that endpoint.
- Store `settings.booking_travel_origin`: merchant's full origin address, configured through a future protected merchant setting UI.

## Provider response contract
The configured endpoint receives a JSON POST:
```json
{ "origin": "merchant address", "destination": "customer address", "mode": "driving" }
```
It must return:
```json
{ "duration_minutes": 24, "provider": "provider-id", "reference": "estimate-id" }
```
Duration must be an integer from 0 to 600. Provider and reference must be non-empty strings. The adapter uses an 8-second timeout and no cache.

## Current state / safety
- No routing vendor has been selected or connected in this repo yet.
- If the endpoint or token is absent, travel-required booking submission returns a service-unavailable response; it does not estimate by straight-line distance or accept client values.
- The merchant origin is read from store settings. Do not expose it in public storefront responses.
- This route does not yet implement rate limiting, customer/merchant notifications, idempotency keys, or the booking UI.
- Run migration and API integration tests in a disposable database before any real use.
