# Ekhaya Hub — Milestone 3 Pilot Acceptance

## Release rule

Do not invite merchants or customers to use checkout until every critical acceptance case below passes in an isolated staging environment. Do not run test orders, EFT confirmations, or payment callbacks against the production Supabase project.

Current implementation branch: `test/milestone-3-pilot-acceptance`  
Base: `fix/eft-rpc-types-and-stock-safety`  
Production database: `rlylfwvxxdxzmicxjbiy` — read-only for this milestone until separately approved.

## Environment gate

- [ ] Dedicated non-production Supabase database with the branch migrations applied.
- [ ] Preview deployment explicitly configured to use only that non-production database.
- [ ] Confirm preview callback/return URLs point to the preview app, not the production canonical URL.
- [ ] PayFast sandbox merchant credentials configured in the isolated test store.
- [ ] SMTP test delivery verified using the existing Ekhaya sender configuration, without emailing real customers.
- [ ] Expired-stock scheduler endpoint and repository secrets verified in the isolated environment.
- [ ] Seeded test store, products, stock, merchant account and customer mailbox.

**Status: BLOCKED.** The existing Hub Supabase project is production. The current Vercel project has no branch-specific preview environment variables; shared preview settings include production-linked configuration. The separate project `bbhuplohlpxhyqvoiwel` is not configured as Hub staging and must not be repurposed without explicit confirmation.

## Acceptance cases

| ID | Scenario | Expected result | Status |
|---|---|---|---|
| CART-01 | Add products, change quantities, remove items | Cart totals update correctly and persist for the store | Not run — staging blocked |
| CART-02 | Submit altered client-side price or invalid quantity | Server uses catalogue prices and validates quantities; client values cannot set the charged total | Not run — staging blocked |
| CHECKOUT-01 | Collection order | Collection details shown; no delivery fee added | Not run — staging blocked |
| CHECKOUT-02 | Flat-rate delivery | Server-calculated delivery fee and total are correct | Not run — staging blocked |
| CHECKOUT-03 | Free-delivery threshold | Fee is removed only when the configured threshold is reached | Not run — staging blocked |
| CHECKOUT-04 | Delivery-quote order | Order remains unpaid; merchant must confirm delivery fee before payment | Not run — staging blocked |
| EFT-01 | EFT order placed | Correct bank details/reference shown; order remains unpaid pending merchant confirmation | Not run — staging blocked |
| EFT-02 | Merchant confirms EFT | Authorized confirmation changes payment state once; duplicate confirmation has no duplicate effect | Not run — staging blocked |
| EFT-03 | Unauthorized EFT confirmation | Request is rejected and order remains unpaid | Not run — staging blocked |
| PAYFAST-01 | Valid sandbox payment | Signed, server-validated callback with matching amount confirms the order | Not run — sandbox unavailable |
| PAYFAST-02 | Wrong amount, merchant, signature or invalid source | Callback is rejected; order remains unpaid | Not run — sandbox unavailable |
| PAYFAST-03 | Duplicate successful callback | Payment confirmation remains idempotent; no duplicate stock or email side effects | Not run — sandbox unavailable |
| STOCK-01 | Failed/cancelled/expired unpaid order | Reserved stock is released exactly once | Not run — staging blocked |
| STOCK-02 | Paid order | Stock is not released by unpaid-order expiry; fulfilment remains available | Not run — staging blocked |
| EMAIL-01 | Order placement | Customer and merchant notifications are sent once; failed sends remain retryable | Not run — SMTP test blocked |
| EMAIL-02 | Payment confirmation and fulfilment updates | Correct customer receives each event once | Not run — SMTP test blocked |
| FULFIL-01 | Merchant processes an unpaid order | Dispatch/delivery actions remain blocked until payment is confirmed | Not run — staging blocked |
| FULFIL-02 | Paid order fulfilment | Merchant can update status/tracking; paid order cannot be cancelled through the unpaid cancellation path | Not run — staging blocked |
| AUTH-01 | New merchant registration, email verification and login | Account is created, verification link works, and verified merchant can sign in | Not run — staging blocked |
| AUTH-02 | Business onboarding | Workspace/store is created for the authenticated merchant only | Not run — staging blocked |

## Required evidence to mark a case passed

For each test, record the environment URL, test account/store, steps, expected result, actual result, timestamp, and relevant sanitized application/database logs. Never include passwords, API keys, payment credentials, or customer personal data in the evidence.

## Known implementation note

The cart copy was corrected in this milestone branch: it now directs customers to review the store's configured collection, delivery and payment options and clarifies that an order is not marked paid until payment is confirmed.

## Exit criteria

- Every critical case passes in isolated staging.
- No duplicate payment confirmation, email notification, stock release, or merchant confirmation is observed.
- No unpaid order can be dispatched or delivered.
- Customer and merchant journeys are verified in a real browser.
- Remaining defects are fixed and CI passes on the final candidate commit.
- Production migration, merge, and deployment remain separate approval-gated operations.
