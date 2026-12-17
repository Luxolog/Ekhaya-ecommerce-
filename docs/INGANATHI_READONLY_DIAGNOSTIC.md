# Inganathi Store Dashboard Diagnostic (safe, non-production)

This script is intended to be run manually against a LOCAL or isolated DEVELOPMENT environment only. It does not write to the database, alter account access, or publish the store.

## Purpose
Determine whether the signed-in account's dashboard client is connected to the same Supabase project that contains Inganathi Driving Academy, and whether its current user can read the target store.

## Steps
1. In local/dev environment, sign in as the intended Hub owner account (`luxolog@ekhayatech.co.za`).
2. Open browser DevTools Console and run the read-only checks below after the app's Supabase client is available. Do not paste keys or session tokens into console or logs.
3. Compare the project host with the project known to contain the store. If they differ, stop: do not copy or create another store until the production/dev project identity is confirmed.
4. If host matches but store query returns no row, inspect auth user ID and the store's owner_user_id/store_members membership in that same project. Check RLS policies using the authenticated client.
5. Run the dashboard and store-detail route against the isolated environment. Confirm Inganathi appears once and opens correctly, while existing stores remain visible.

## Expected identifiers
- Store ID: `cc665ab4-a67c-4dff-80b6-8855a5549391`
- Slug: `inganathi-driving-academy`
- Intended owner email: `luxolog@ekhayatech.co.za`

## Safety
- Read-only checks only.
- Never print publishable/service-role keys, cookies, access tokens, or full user records.
- No production environment edits, DNS changes, data movement, publishing, merge, or deployment.
- Store must remain draft until owner configures content and explicitly approves launch.

## Query checks (use the existing authenticated Supabase client)
```ts
const { data: { user }, error: authError } = await supabase.auth.getUser();
const { data: targetStore, error: storeError } = await supabase
  .from("stores")
  .select("id,name,slug,status,owner_user_id")
  .eq("id", "cc665ab4-a67c-4dff-80b6-8855a5549391")
  .maybeSingle();
const { data: memberships, error: membershipError } = await supabase
  .from("store_members")
  .select("store_id,role")
  .eq("user_id", user?.id ?? "");

console.info({
  projectHost: new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).host,
  signedIn: Boolean(user),
  userId: user?.id ?? null,
  targetStoreVisible: Boolean(targetStore),
  targetStoreStatus: targetStore?.status ?? null,
  membershipFound: (memberships ?? []).some(
    (membership) => membership.store_id === "cc665ab4-a67c-4dff-80b6-8855a5549391"
  ),
  authError: authError?.message ?? null,
  storeError: storeError?.message ?? null,
  membershipError: membershipError?.message ?? null,
});
```

Note: `process.env` is available in server-side/local diagnostics, not necessarily browser console. For browser checks, use the already-created client and pass the known project host as a non-secret constant, or run this in a server-side dev-only script. Do not expose environment keys.
