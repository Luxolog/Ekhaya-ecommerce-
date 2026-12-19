# Ask Luxolo — service configuration

The public Ask Luxolo chat endpoint is `/api/luxolo/chat`. Keep all credentials server-side; never add them to a `NEXT_PUBLIC_*` variable or browser code.

## Required production variables

- `OPENAI_API_KEY`: server-side key used for the Moderation and Responses API requests.
- `UPSTASH_REDIS_REST_URL`: Upstash Redis REST endpoint used for shared, atomic rate limiting.
- `UPSTASH_REDIS_REST_TOKEN`: private Upstash REST token. Store it as a secret.

## Optional

- `OPENAI_MARKETING_MODEL`: public guide Responses API model name. Defaults to `gpt-4.1-mini`.\n- `OPENAI_STORE_BUILDER_MODEL`: optional model for authenticated store blueprint generation. Defaults to `OPENAI_MARKETING_MODEL`, then `gpt-4.1-mini`.

## Protection and request behavior

- Shared rate limit: 12 chat requests per IP per 60-second window. The IP is SHA-256 hashed before it is used as a Redis key.
- Development can use a local in-memory limiter. Production fails closed with HTTP 503 if the shared Redis limiter is not configured or unavailable.
- Request body is read with a 16 KB stream cap; each message is limited to 1,200 characters, and each conversation to 10 alternating messages.
- Latest user message is checked with OpenAI Moderation before the answer request.
- Responses use a 600-token output cap, a 25-second timeout, and `store: false`.
- Account-specific information and actions are not available to the public assistant. Direct users to sign in or the official contact page.
- No deployment or production environment changes are performed by this documentation change.

## Before release

1. Set the three required production secrets in the hosting environment.
2. Confirm the Upstash Redis database is active and the REST URL/token pair belong to it.
3. Run repository type-check and build checks.
4. Test valid chat, malformed payload, oversized payload, alternating roles, moderation rejection, rate-limit response, provider timeout/error, keyboard close, retry, new chat and mobile viewport.
5. Confirm secrets are not present in client bundles or logs.
6. Release only after explicit deployment approval.
\n## Merchant store blueprint builder\n\n- Authenticated dashboard route: `/dashboard/luxolo-builder`.\n- Authenticated generation endpoint: `/api/luxolo/store-blueprint`; it returns a structured blueprint for merchant review and does not create, update, or publish a store.\n- The blueprint contains business copy, homepage text, a theme/color recommendation, categories, draft page copy, up to five illustrative product descriptions, and questions to confirm. Product prices are always left for the merchant to enter.\n- Ekhaya SEO is identified as a separate R49 paid service and is excluded from the store blueprint. Checkout and fulfillment are not yet operational.\n- Do not expose the blueprint endpoint through the public chat assistant. Before release, add/verify a dedicated authenticated generation rate limit, input/output moderation, tenant-safe draft application, and end-to-end tests.\n