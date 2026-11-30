# Ekhaya Hub production release executor

This workflow is deliberately manual and is not enabled until the reviewed PR is merged and the GitHub environment is configured.

## Required GitHub configuration

Create a GitHub Environment named `production` and configure required reviewers (the owner/authorised approver). Add these environment secrets:
- `VERCEL_TOKEN`: a dedicated Vercel token with access only to the Ekhaya Hub project/team where possible.
- `RELEASE_EXECUTOR_TOKEN`: a long random secret matching the Vercel server environment variable of the same name.

Add these environment variables:
- `HUB_EXECUTOR_URL`: `https://hub.ekhayatech.co.za`
- `VERCEL_ORG_ID`: `team_qv75Y71xEv7r4xjPQ2NohHtQ`
- `VERCEL_PROJECT_ID`: `prj_DdPuHd84pQb2A0X82pGBIbSZ4RVs`.

Also add `RELEASE_EXECUTOR_TOKEN` to the Vercel project as a server-only Production environment variable. Never expose it with a NEXT_PUBLIC_ prefix.

## Release sequence

1. The authorised user requests an OTP for project `ekhaya-hub`, production, and the full 40-character commit SHA.
2. The OTP is emailed to the fixed approver address and verified in the Hub.
3. The owner manually starts **Approved production release** from the `main` branch, supplying the exact request ID and same full SHA.
4. The executor endpoint atomically claims the approval. The database changes it from `approved` to `consumed`; a second attempt, expired code, wrong project or wrong SHA is rejected.
5. GitHub checks out that exact SHA and deploys it to Vercel Production.

The GitHub Environment approval is an additional independent release hold. Do not add a Vercel token or executor token as ordinary repository secrets. Do not enable automatic production deploys, deploy hooks or an alternate release workflow. Review all Vercel project integrations and access tokens before declaring bypass protection complete.

## Important limitation

A successful claim is consumed before the Vercel build starts. If the build fails, issue a fresh OTP approval for a new release attempt. This avoids replaying the same approval.
