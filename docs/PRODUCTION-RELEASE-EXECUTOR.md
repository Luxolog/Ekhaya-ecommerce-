# Ekhaya Hub production release executor

Production deployments are manual and require a fresh explicit approval tied to the exact project, environment and full commit SHA.

## Approval format

The user must provide this exact approval in the release conversation:

`APPROVE — Ekhaya Hub, production, commit <FINAL_COMMIT_SHA>.`

The GitHub Actions workflow also requires the exact word `APPROVE` and the same 40-character commit SHA. **No OTP, email code, approval request ID, or OTP verification endpoint is required.**

## Release workflow

The manual workflow is available only from the active Vercel production branch:

`feature/payfast-checkout-security-validated`

It:
1. Requires exact `APPROVE` and a full 40-character commit SHA.
2. Verifies the approved commit is reachable from the active production branch.
3. Checks the immutable Vercel project ID for `ekhaya-hub`.
4. Builds the exact approved commit without deploying.
5. Deploys only the prebuilt output after the protected GitHub `production` Environment approval is granted.

A failed validation or build stops before deployment. A new commit requires a new explicit approval.

## Required GitHub configuration

Create a GitHub Environment named `production` with the authorised owner/reviewer as a required reviewer.

Configure the following environment secret:
- `VERCEL_TOKEN`: a dedicated token with access to the Ekhaya Hub Vercel project/team.

Configure the following environment variable:
- `VERCEL_SCOPE`: `luxolog`.

Do not store provider credentials in source code or repository variables.

## Automatic deployment safety

The repository's `vercel.json` disables automatic Git deployments. Do not re-enable automatic deployments or create preview deployments as part of normal development. CI builds and isolated database tests do not deploy.

## Explicit exclusions

- No production database migrations are applied by this workflow.
- No live payment provider is activated by this workflow.
- Paystack, PayFast and iKhokha acceptance tests must be completed separately before enabling live billing.
- DNS ownership verification does not mean custom-domain routing or SSL is active.
