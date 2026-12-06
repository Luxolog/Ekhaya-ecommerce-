# PayFast Milestone 7 — Checkout Integration and Customer Experience

**Status: IN PROGRESS — SOURCE HARDENING IMPLEMENTED; END-TO-END TESTS OUTSTANDING**

## Findings and changes

- Guest checkout stores a 256-bit random capability hash in the database; the raw capability is returned with private/no-store caching and retained in session storage for safe retry.
- PayFast initiation validates the capability, order state, currency, amount and merchant environment. It reuses an existing pending attempt and its original merchant payment reference, and fails closed on mismatches.
- Browser return pages poll the server-side payment status endpoint. They do not mark an order paid.
- A confirmed failed/cancelled payment is terminal for that order under the current state model. The checkout UI previously offered a retry that the server would reject because the order had been marked failed. The UI now clears the retry capability and instructs the customer to place a new order instead. Ambiguous/pending initiation recovery continues to reuse the same pending attempt.
- The storefront order API now requires JSON, bounds streamed request bodies to 32 KiB, rejects malformed/oversized payloads, and returns a generic error instead of exposing raw database exception messages.

## Outstanding verification

- Add route and checkout integration tests for successful, pending, failed, cancelled, expired and malformed requests.
- Verify retry recovery after a lost initiation response.
- Verify mobile and desktop behaviour with browser automation or equivalent evidence.
- Confirm customer messaging against actual sandbox callback sequences.

## Acceptance

**Not passed.** Source hardening is implemented, but no end-to-end browser or PayFast sandbox evidence is available.
