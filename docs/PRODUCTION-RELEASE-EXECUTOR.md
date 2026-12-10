# Ekhaya Hub production release executor

The production release workflow is manual. It does not run on pushes and is not active until the release workflow is merged into `main` and the GitHub Environment is configured.

## Approval model — no OTP

A fresh explicit approval is required for every production release and must be bound to the exact project, environment and full commit SHA.

The required approval in the release conversation is:

`APPROVE — Ekhaya Hub, production, commit <FINAL_COMMIT_SHA>.`

The manual GitHub workflow also requires the exact word `APPROVE` and the same full 40-character commit SHA. **No OTP, email code, approval request ID, or OTP verification endpoint is required.**

The workflow is restricted to manual dispatch from `main`, verifies that the approved commit is reachable from `main`, verifies the immutable Vercel project ID for `ekhaya-hub`, builds the exact approved source, and deploys only that prebuilt output. The GitHub `production` Environment remains an independent human approval hold.

## Required GitHub configuration

Create a GitHub Environment named `production` and configure the authorised owner/reviewer as a required reviewer.

Add this environment secret:
- `VERCEL_TOKEN`: a dedicated Vercel token with access to the Ekhaya Hub project/team.

Add this environment variable:
- `VERCEL_SCOPE`: `luxolog`.

Do not put secrets in ordinary repository variables or source code. Restrict who can edit workflows and environment configuration.

## Release sequence

1. Finish code, database and provider acceptance checks.
2. Record the fresh approval in the conversation using the exact approval format above and the final commit SHA.
3. Manually start **Approved production release** from the `main` branch, entering `APPROVE` and that same full commit SHA.
4. The GitHub `production` Environment reviewer approves the workflow run.
5. The workflow verifies the exact commit and Vercel project, builds the approved source without deploying, then deploys the already-built output to Vercel Production.

A failed validation or build stops before deployment. A different commit, project, environment, or non-`main` workflow dispatch is rejected. A new commit requires a new explicit approval.

## Important limitations

- This remains an open draft PR and is not deployed.
- Vercel Hobby does not provide native Deployment Policies.
- Branch protection and alternate deployment routes (Vercel Git integration, deploy hooks, API/CLI credentials and connected integrations) must be reviewed before calling the release gate complete.
- No production deployment, production migration, or live payment activation is performed by these code changes.
