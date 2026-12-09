# Free-plan storefront workflow

Free stores use customer enquiries rather than online checkout.

- Merchant account email must be verified.
- Merchant must have an active Free subscription and own the store.
- Store name, description and at least one published product are required.
- Free stores can publish without a payment gateway or delivery configuration.
- Customers add published products to an enquiry list and submit their name, email, optional phone and message.
- The database reloads product names and prices from the store catalogue; browser-supplied prices are ignored.
- Enquiries are stored in \`store_enquiries\`, separate from \`orders\`.
- Enquiry submission does not create an order, payment transaction, checkout token, stock reservation or inventory deduction.
- Store owners can review enquiries and set statuses: New, Contacted, Quoted, Accepted, Declined, Converted or Closed.
- Merchant access is protected by row-level security and store-owner checks.

Operational limitations before public launch:
- Add and verify abuse/rate limiting and bot protection for public enquiry submissions.
- Add a merchant notification delivery path only after the existing email pipeline has been tested; the dashboard remains the source of truth meanwhile.
- Apply the migration to an isolated development database and run end-to-end tests for tenant isolation, no order creation and unchanged stock.
- Confirm the storefront deployment and public URL separately. This code change does not deploy or publish a live store.

## Free and paid storefront separation

- Published storefronts expose only the active plan code through the `get_storefront_plan` RPC.
- Free product pages label the cart action as an enquiry; Free cart pages show the enquiry form and do not offer checkout.
- Paid product pages use a shopping-bag label; paid cart pages link to the existing PayFast checkout flow.
- The checkout page redirects Free stores back to their enquiry cart.
- The database prevents creation of a checkout capability unless the store owner has an active/trialing, active paid plan. The lower-level order RPC is no longer executable by anon/authenticated roles.
- A failed Free checkout attempt rolls back the order, checkout token and inventory changes in the same database transaction.
- Regression coverage verifies Free rejection and paid checkout capability creation against the disposable local database.


## Enquiry submission protection and merchant access

- The public enquiry API accepts JSON only and caps the request body at 16 KiB.
- Customer email is normalised and validated before the database RPC is called.
- The database RPC enforces a maximum of five valid submissions per store and normalised customer email in a 15-minute window. It stores a SHA-256 email digest for the counter rather than another plaintext email copy.
- The rate limit is enforced inside the security-definer RPC, so direct RPC calls cannot bypass it. The API returns HTTP 429 when the limit is reached.
- Store owners and authorised store members with owner, admin or manager roles can access the merchant enquiry dashboard. Row-level security remains the independent database enforcement layer.
- Enquiry status updates validate the store, enquiry, allowed status, authenticated user and manager membership. Database update grants restrict the changed field to status.
- The merchant dashboard remains the source of truth for enquiries. Customer/merchant email notifications are not claimed as operational until the configured delivery pipeline passes an end-to-end test.

## Current validation scope

The local Free-plan SQL regression test submits five enquiries, verifies persistence, checks that no order or payment is created, confirms inventory remains unchanged, and verifies that a sixth submission in the same window is rejected. Full browser acceptance and separate-account tenant-isolation testing remain required before declaring the development pilot complete.
