# Inganathi Hub dashboard access — isolated fix plan

## Production protection

This work is on `fix/inganathi-store-dashboard-access`, branched from `main`. Do not merge or deploy without explicit owner approval. Do not alter production environment variables, DNS, routing, or production data as part of this investigation.

## Known facts

- Store ID: `cc665ab4-a67c-4dff-80b6-8855a5549391`
- Store slug: `inganathi-driving-academy`
- Intended Hub owner account: `luxolog@ekhayatech.co.za`
- The dashboard page queries `stores.owner_user_id = auth user.id` and `store_members.user_id = auth user.id`, then deduplicates stores.
- The store overview route queries `stores` by ID using the signed-in user's Supabase client and calls `notFound()` if RLS or the active project returns no row.
- Supabase client uses `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` at runtime.
- The live direct store route currently showed 404; dashboard showed three other stores.
- Vercel project `ekhaya-hub` was found, but project details and environment access returned 403, so the production Supabase project cannot be verified from this tool session.

## Safe next diagnostic

1. In a separate development deployment or local environment, verify the configured Supabase project URL against the database containing the Inganathi row.
2. Sign in with the intended account and log only non-sensitive diagnostics: project host, auth user ID, owned-store count, member-store count, and whether the target store ID is returned. Never log keys or session tokens.
3. Confirm RLS policies permit the owner/member to select the store and its related workspace records.
4. If the test environment matches the expected project but still fails, fix only the relevant ownership/list query or policy in this branch and test existing merchants.
5. Keep the store draft until catalogue/design is ready. No production changes, merge, or deployment without explicit approval.
