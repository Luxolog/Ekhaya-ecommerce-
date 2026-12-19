# Ekhaya Digital — Cloudflare Workers / OpenNext Setup

This repository is being prepared for Cloudflare Workers using the OpenNext adapter. This guide is for the isolated migration branch and does not authorize a production deployment or DNS change.

## Build and preview

- Install dependencies with the repository's package manager.
- Run `npm run typecheck`.
- Run `npm run build` for the native Next.js build.
- Run `npm run cf-build` to transform the Next.js output for Workers.
- Run `npm run preview` to build and preview in the Workers runtime.

The OpenNext adapter runs the package `build` script as its Next.js build step. Keep that script mapped to `next build`.

## Supabase variables

The public client needs one of the supported public keys:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (preferred)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (legacy fallback supported by the migration branch)

The server-side admin client additionally requires:

- `SUPABASE_SECRET_KEY` — server-only secret; never expose with a `NEXT_PUBLIC_` prefix.

The project URL and public key must come from the same intended Supabase project. The current repository's `.env.example` points to a different project URL than the migration brief; verify the correct pair with the project owner before configuring Cloudflare. Do not use the example key blindly.

## Other environment variables in the repository example

Review and configure only the features that are enabled and require them:

- `MERCHANT_SMTP_ENCRYPTION_KEY` — server-side encryption key for stored merchant SMTP settings.
- `CRON_SECRET` — protects notification dispatch.
- `EKHAYA_HUB_INTEGRATION_SECRET` — shared server-side integration secret.
- `NEXT_PUBLIC_APP_URL` — canonical application URL where applicable.

Contact form SMTP configuration is also read from:

- `CONTACT_SMTP_HOST`
- `CONTACT_SMTP_USER`
- `CONTACT_SMTP_PASS` or `DEPLOYMENT_SMTP_PASSWORD`
- `CONTACT_SMTP_PORT` or `DEPLOYMENT_SMTP_PORT`
- `CONTACT_FROM_EMAIL`

SMTP passwords and encryption/integration/cron keys must be stored as Cloudflare Secrets, not plain text `vars`.

## Workers Builds configuration

Workers Builds has a separate build-time environment from the deployed Worker runtime. A variable configured in one scope is not automatically available in the other.

Configure the public Supabase URL and public key in **Settings → Build → Build variables and secrets** so Next.js can inline public values during its build.

Configure runtime variables and secrets in **Settings → Variables and Secrets** (and Preview settings when previewing). If a value is required in both phases, configure it in both places. Mark sensitive build variables as secrets to prevent values appearing in logs.

Suggested CI commands after dependency installation:

- Build command: `bun run cf-build` (or the equivalent command for the selected package manager)
- Preview command: `bun run preview`

Do not set a production deploy command or connect production custom domains until preview validation and explicit approval.

## Cloudflare configuration

- Worker name: `ekhaya-ecommerce`
- Adapter: `@opennextjs/cloudflare`
- Wrangler entry: `.open-next/worker.js`
- Static assets: `.open-next/assets`
- Compatibility: `nodejs_compat`

## Verification checklist

- [ ] Dependency installation completes and lockfile is committed for the chosen package manager.
- [ ] TypeScript check passes.
- [ ] Next.js build passes with the correct build variables.
- [ ] OpenNext build passes.
- [ ] Worker preview starts.
- [ ] Login, session refresh, dashboard, and username login work.
- [ ] Store domain resolution and storefront routing work.
- [ ] Inganathi store, product images, product detail, and cart flows are verified.
- [ ] Contact form and mail-dependent functions are tested with configured credentials.
- [ ] Runtime logs show no critical exceptions.
- [ ] Production remains unchanged until approval.

## Current limitation

Repository changes can be made through the connected GitHub integration, but dependency installation and local Worker preview require a runtime with repository/network access. A successful GitHub file update is not evidence of a successful build or runtime test.
