# Ekhaya Elevate — First Merchant Pilot Acceptance

Status: manual acceptance runbook. This document does not certify a live environment or replace CI.

## Safety boundary

- Use a dedicated test merchant/store and test customer records first.
- Do not run migrations against production or change live DNS, domain routing, email/MX, payment credentials, or storefront content as part of this checklist.
- Keep provider secrets server-side. Never use `NEXT_PUBLIC_` for `OPENAI_API_KEY` or Upstash credentials.
- Do not invite an external merchant until the full walkthrough passes in the connected test environment.

## Required configuration

- Supabase project URL and anon key for the application.
- `OPENAI_API_KEY` for Ask Luxolo.
- Optional model override: `OPENAI_MARKETING_MODEL` (default `gpt-4.1-mini`).
- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` for shared production rate limiting. Production chat fails closed if shared rate limiting is not configured or unavailable.
- Apply the Elevate Discover and Convert schema migrations to the test database in the documented migration order; confirm repeatability and owner-level row isolation.

## Acceptance walkthrough

### 1. Merchant identity and access

- Sign up or use a dedicated test merchant account; verify email and sign in.
- Create a business store and confirm it appears only to its owner.
- Open `/dashboard/elevate`; confirm the checklist reflects persisted store/profile/audit/proposal records, not a manually toggled completion flag.
- Confirm a second account cannot read or edit the first merchant's profile, audits, proposals, invoices, payments, or customer records.

### 2. Discover

- Save a business profile with business name, website URL, and marketing details.
- Run a website readiness scan on a public test URL; verify understandable results and recommendations.
- Save the report, refresh, and confirm it remains in audit history for the correct merchant.
- Confirm the dashboard does not claim it created or verified a Google Business Profile, published campaigns, or guaranteed search placement.

### 3. Convert — proposal

- Create a proposal with test customer name/email, title, line items, amount, and validity date.
- Open the client-facing proposal URL in a separate logged-out browser session.
- Verify the client can accept, decline, or request changes and that the response is visible to the owning merchant.
- Verify another merchant cannot view or update this proposal.

### 4. Convert — invoice, payment, customer account

- Create an invoice from the supported workflow and confirm invoice number, customer, totals, and status.
- Record a test offline payment and confirm the invoice/customer balance updates correctly.
- Open the customer statement and confirm invoice/payment entries and balance are consistent.
- Confirm this workflow does not imply online gateway payment collection unless a gateway has been separately implemented and tested.

### 5. Ask Luxolo

- Open the assistant from the public site, `/luxolo`, and the merchant dashboard.
- Verify welcome, suggestion prompts, message submission, response, close/reopen, and new-chat reset.
- Verify `/luxolo?` entry behavior from the dashboard link and that the query parameter is removed after opening.
- Verify invalid/oversized requests are rejected, moderation errors fail safely, rate limits work, and missing API key returns the friendly 503 fallback.
- Verify the assistant does not claim to access merchant account data or perform platform actions; direct account-specific questions to the signed-in dashboard/contact channel.
- Check keyboard Escape close, input focus, and mobile layout.

## Exit criteria

- CI typecheck and production build pass on the exact pilot head commit.
- Required migrations pass against a disposable connected test database, including repeatability and cross-owner isolation.
- All walkthrough sections pass with evidence (screenshots/log references, no secrets or customer personal data).
- No high-severity defects remain; all known limits are shown honestly in the interface.
- A separate explicit approval is obtained before production deployment, live migration, or external merchant onboarding.

## Current known limits to disclose

- Elevate Grow and Insights are not live yet.
- Discover is a profile/readiness workflow; it does not guarantee visibility or publish listings/campaigns.
- Convert supports proposal response, invoice records, and manual payment tracking as implemented; online payment collection is not connected.
- Ask Luxolo requires a server-side provider key and production shared rate-limit configuration; connected-environment testing remains necessary.
