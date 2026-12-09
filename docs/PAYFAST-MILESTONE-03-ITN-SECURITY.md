# PayFast Milestone 3 — ITN Security Review

**Date:** 6 December 2026  
**Branch:** `feature/payfast-checkout-security-validated`  
**Reviewed implementation:** ITN route at current branch head; PayFast start route includes bounded request parsing and a ZAR-only guard.

## Source review findings

### Request and payload handling

- ITN accepts only `application/x-www-form-urlencoded`.
- Request body is streamed with a 16 KiB maximum.
- UTF-8 decoding is fatal on malformed sequences.
- Maximum 40 fields; key length limited to 100 and value length to 4096.
- Duplicate keys are rejected.
- Required payment reference, provider payment ID, merchant ID, gross amount and status are required.

### Signature and provider validation

- Signature input is assembled from the received form fields excluding `signature`, preserving the posted order.
- URL encoding uses `+` for spaces and uppercase percent escapes.
- Merchant passphrase is appended before MD5 hashing when configured.
- Signature comparison uses a constant-time comparison after checking equal byte lengths.
- The unsigned parameter string is posted to the environment-specific PayFast `/eng/query/validate` endpoint and must return exactly `VALID`.
- This matches PayFast's current custom ITN documentation, which constructs the parameter string up to (but excluding) the signature and posts that string to the validation endpoint.

Official references:
- https://developers.payfast.co.za/docs/itn-instant-transaction-notification/
- https://developers.payfast.co.za/docs

### Merchant, amount and environment binding

- The payment reference selects one PayFast transaction and its store.
- The configured store PayFast credentials determine expected merchant ID and sandbox/live validation host.
- Gross amount must match the stored transaction amount within one cent.
- Confirmation RPC separately checks transaction amount and order grand total.
- PayFast's custom checkout integration is ZAR-denominated. The start route now rejects orders whose currency is not `ZAR`, rather than silently treating another currency amount as rand.
- The persisted transaction environment is checked during retry recovery.

### Source IP validation

- Production ITN checks `x-real-ip` against PayFast's published IPv4 ranges.
- The configured ranges match PayFast's current developer documentation, including `197.97.145.144/28`, `41.74.179.192/27`, `102.216.36.0/28`, `102.216.36.128/28` and `144.126.193.139/32`.
- Sandbox currently bypasses source-IP filtering; signature and PayFast server validation still apply.
- The trust assumption remains that the app receives `x-real-ip` from a trusted ingress that overwrites untrusted client-supplied values. This must be verified in the actual approved hosting topology before production.

## Changes made in this milestone

- Added explicit ZAR-only guard to PayFast start.
- No relaxation of signature, merchant, amount, server-validation or source-IP checks.
- No live endpoint was contacted by the application; the official documentation was reviewed as reference material only.

## Acceptance status

**IN PROGRESS — source review completed; automated and sandbox evidence pending.**

- ITN malformed-input, signature and replay tests are not yet present.
- No actual PayFast sandbox ITN sample has been processed.
- Contradictory and out-of-order event behaviour is enforced in database RPC state checks by inspection but still needs tests.
- Source-IP ingress trust is not runtime-verified.
- CI must pass on the final code commit after these changes.

No deployment, hosted DB operation, live payment or cron activation was performed.
