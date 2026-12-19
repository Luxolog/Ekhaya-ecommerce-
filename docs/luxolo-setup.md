# Ask Luxolo — service configuration

The public Ask Luxolo chat endpoint is `/api/luxolo/chat`. Keep all credentials server-side; never add them to a `NEXT_PUBLIC_*` variable or browser code.

## Required production variables

- `OPENAI_API_KEY`: server-side key used for the Moderation and Responses API requests.
- `UPSTASH_REDIS_REST_URL`: Upstash Redis REST endpoint used for shared, atomic rate limiting.
- `UPSTASH_REDIS_REST_TOKEN`: private Upstash REST token. Store it as a secret.

## Optional

- `OPENAI_MARKETING_MODEL`: Responses API model name. Defaults to `gpt-4.1-mini`.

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
