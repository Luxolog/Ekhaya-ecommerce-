# First Merchant Acceptance Test — Ekhaya Scents

## Purpose
Validate the Hub merchant journey against a controlled Ekhaya Scents pilot store before onboarding a customer merchant. This is a test plan, not approval to publish or deploy.

## Preconditions
- Run only in an isolated test/staging environment with test credentials and non-production data.
- Confirm the pilot store is owned by the intended Hub owner and the merchant account has the intended store membership.
- Keep the storefront unpublished unless the environment is explicitly designated for public test traffic.
- Do not enable live payment credentials, run real charges, or modify production DNS/database state.
- Record branch, commit SHA, environment, tester, and date before testing.

## Acceptance checks

### 1. Authentication and merchant isolation
- [ ] Owner can sign in and see the pilot store in the store list.
- [ ] Authorized store owner/admin can open the workspace and configuration areas.
- [ ] A different merchant cannot access the pilot store by changing the store ID in a URL or request.
- [ ] Demo merchant restrictions remain in force; demo access does not grant publishing, ownership transfer, or access to other stores.

### 2. Brand and storefront configuration
- [ ] Store name, logo, tagline, homepage copy, announcement, about content, and public contact details save and reload.
- [ ] Theme and colour changes persist without clearing saved content.
- [ ] Public preview reflects saved content and selected theme.
- [ ] Unpublished store remains unavailable to ordinary public visitors.

### 3. Product catalogue
- [ ] Create a product with name, description, category, price, inventory and image.
- [ ] Edit and save each field; refresh and verify persisted values.
- [ ] Product image is visible in merchant catalogue and public storefront.
- [ ] Product search and category filters return correct results.
- [ ] Unavailable or draft products are not accidentally exposed as purchasable.

### 4. Customer storefront and cart
- [ ] Storefront loads on desktop and mobile widths.
- [ ] Product detail, collection links and navigation work.
- [ ] Add/remove items and quantity updates produce correct cart totals.
- [ ] Cart handles empty, invalid, and out-of-stock states clearly.
- [ ] Delivery and collection options show the correct fee and customer fields for each configured scenario.

### 5. Checkout, payment and order safety
- [ ] Test checkout only with the configured sandbox/test gateway.
- [ ] No order is marked paid unless a verified gateway callback or trusted server-side test path confirms payment.
- [ ] Failed, cancelled, duplicate, and pending payment attempts remain accurately represented.
- [ ] Customer confirmation and merchant order notification are verified in test mailboxes.
- [ ] Merchant can view the order and its payment/fulfilment state; unrelated merchants cannot.

### 6. Closeout
- [ ] Capture screenshots/logs for each failed or blocked check without exposing secrets or customer data.
- [ ] Classify every item as PASS, FAIL, or BLOCKED and link defects to issue/commit.
- [ ] Do not proceed to production or live payment until all launch-critical checks pass and explicit deployment approval is obtained.

## Results
| Area | Result (PASS / FAIL / BLOCKED) | Evidence / issue |
|---|---|---|
| Authentication & isolation | | |
| Brand & content | | |
| Catalogue | | |
| Storefront & cart | | |
| Checkout & payment safety | | |
| Notifications & orders | | |
| Mobile usability | | |

## Current known caveats
This runbook does not claim that runtime checkout, payment callbacks, SMTP delivery, or production custom-domain routing have been proven. Verify these explicitly in the test environment; mark unavailable dependencies BLOCKED rather than assuming success.
