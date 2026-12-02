# Ekhaya Hub production release executor

The production release workflow is manual. It does not run on pushes and is not active until this PR is merged and the GitHub Environment is configured.

## Authorised approvers and OTP delivery

OTP messages are sent to both approved inboxes:
- `gozongo@live.com`
- `luxolog@ekhayatech.co.za`

Either authorised account may request and verify an OTP. The exact word `APPROVE` is required when requesting and verifying the production approval. The OTP expires after 10 minutes, permits up to five attempts, and is single-use.

The request is bound to the approved Vercel project slug, immutable Vercel project ID, production environment and full 40-character commit SHA. The release workflow consumes that approval once; a different project, environment or commit is rejected.

## Required GitHub configuration

Create a GitHub Environment named `production` and configure the owner/authorised approver as a required reviewer. Ensure the configured reviewer arrangement permits the repository owner to approve their own manually initiated release if the owner is the sole authorised operator.

Add these environment secrets:
- `VERCEL_TOKEN`: a dedicated Vercel token with access to the Ekhaya Hub project/team.
- `SUPABASE_SERVICE_ROLE_KEY`: the Supabase service-role/secret key for the Ekhaya Hub approval database. Store it only as a protected environment secret.

Add these environment variables:
- `SUPABASE_URL`: `https://rlylfwvxxdxzmicxjbiy.supabase.co`
- `VERCEL_SCOPE`: `luxolog`

Do not put these secrets in ordinary repository secrets or source code. Restrict who can edit workflows and environment configuration.

## Release sequence

1. An authorised approver requests an OTP for project `ekhaya-hub`, production, and the full 40-character commit SHA, entering the exact word `APPROVE`.
2. The OTP is emailed to both approved inboxes.
3. The approver verifies the OTP while entering the exact word `APPROVE`.
4. The owner manually starts **Approved production release** from the `main` branch, supplying the exact request ID and same full SHA.
5. The workflow checks that the commit is reachable from `main`, verifies the exact Vercel project ID, and builds the approved source without deploying.
6. Only after the build succeeds does the workflow call the Supabase RPC. The database atomically changes the approval from `approved` to `consumed` only if project slug, immutable Vercel project ID, production environment, and full commit SHA all match.
7. The workflow deploys the already-built output to Vercel Production.

The GitHub Environment approval is an independent release hold. A failed build occurs before the approval is consumed; once the claim succeeds, a deployment failure requires a fresh OTP approval.

## Important limitations

- This remains an open draft PR and is not deployed.
- Vercel Hobby does not provide native Deployment Policies.
- Branch protection and all alternate deployment routes (Vercel Git integration, deploy hooks, API/CLI credentials and connected integrations) must be reviewed before calling the gate complete.
- OTP email and end-to-end release tests must pass in a safe non-production test setup before activation.
