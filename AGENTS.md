# Deployment approval policy — Ekhaya Hub

This repository is governed by an explicit no-deploy-without-owner-approval rule.

## Default permissions
- You may inspect code, edit files, run local checks, commit, push, and run GitHub CI.
- You must not create, trigger, retry, promote, alias, or otherwise cause a Vercel deployment.
- This prohibition includes preview deployments, production deployments, CLI/API deployments, deploy hooks, and automatic Git deployments.
- Do not change Vercel deployment settings, disable this guard, or re-enable deployment sources as a workaround.

## Required approval
A deployment is permitted only after the owner sends the exact word `APPROVE` in the current conversation for that specific deployment.
The approval request and approval must identify all of:
1. Vercel project: `ekhaya-hub`
2. Environment: `preview` or `production`
3. Exact full commit SHA to deploy

Approval is single-use and applies only to the named project, environment, and commit. A preview approval does not authorize production. Any new commit requires new approval.

The words "proceed", "continue", "fix it", "looks good", or similar are not deployment approval.

## Before asking for approval
- Finish code changes and CI checks.
- Report the exact commit SHA, intended environment, and what will be deployed.
- Wait for the owner to reply with `APPROVE` for those exact details.
- If any detail changes, request approval again.

## Security boundary
Do not create or use an OTP feature inside the Ekhaya Hub application for this purpose. Deployment authorization is an operational control, not a customer-facing product feature.
