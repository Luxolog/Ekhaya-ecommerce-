# Local development (isolated Supabase)

This setup runs a local Supabase stack (Postgres, Auth, Storage and Studio) in Docker. It is separate from both hosted Ekhaya databases. It does not pause, modify, or connect to the live Price Checker or Hub projects.

## Requirements

- Node.js 20+
- Docker Desktop (or Docker Engine) running
- Supabase CLI (the commands below use `npx`, so a global install is not required)

## Start the local stack

From the repository root:

```bash
npx supabase@latest start
```

The first start downloads the local service images and may take several minutes. When it finishes, inspect the local keys:

```bash
npx supabase@latest status
```

## Build a clean local database

Apply the repository migrations to the local database:

```bash
npx supabase@latest db reset
```

This resets **only the local Docker database** and reapplies every migration in `supabase/migrations`. It does not reset either hosted Supabase project.

## Configure the Next.js app

Create `.env.local` in the repository root (it is ignored by Git). Use the local API URL and keys printed by `supabase status`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<local anon/publishable key>
SUPABASE_SECRET_KEY=<local service_role/secret key>
NEXT_PUBLIC_APP_URL=http://localhost:3000
MERCHANT_SMTP_ENCRYPTION_KEY=<generate a local-only 32-byte hex key>
CRON_SECRET=<generate a local-only random secret>
```

Generate local-only secrets (do not reuse production values):

```bash
openssl rand -hex 32
openssl rand -hex 32
```

Keep all server-only keys out of browser code and never commit `.env.local`.

## Run the application

```bash
npm install
npm run dev
```

- App: http://localhost:3000
- Supabase Studio: http://127.0.0.1:54323
- Local Supabase API: http://127.0.0.1:54321

Create test users and test merchant/store data locally. Use PayFast sandbox credentials only for payment-flow testing. Do not add live merchant credentials or make real payments from this environment.

## Stop the local stack

```bash
npx supabase@latest stop
```

## Important limitations

- This is an isolated development environment, not production hosting.
- Supabase local services require Docker; they do not run on Vercel.
- Hosted production remains on the existing Hub Supabase project.
- Local testing does not prove the hosted preview is correctly configured.
- Before deployment, configure the preview against an approved isolated hosted database or perform a controlled production-readiness review. Never point a public preview at production merely to bypass the Free-plan project limit.
