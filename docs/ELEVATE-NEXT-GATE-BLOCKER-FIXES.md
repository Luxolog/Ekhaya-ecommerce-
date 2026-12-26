# Elevate Integration — Blocker Fixes / Next Gate

## Completed
- Inspected actual Digital Supabase project `rlylfwvxxdxzmicxjbiy` (Primary account). The profile table already existed; the initial migration draft incorrectly assumed an `id` column and stricter defaults.
- Reconciled migration source with deployed table shape: `user_id` primary key, nullable business_name, profile_pending/ready/connection_pending states.
- Reapplied RLS grants/policies on the intended Digital Supabase project; authenticated users may read/insert/update only their own row, anonymous role has no table access.
- Added profile table to source DB types and then replaced local schema types with generated types from the live Digital Supabase schema.
- Removed `as any` casts from the Elevate dashboard, account form and all four workspace route foundations.

## Evidence
- Supabase table audit confirms `public.elevate_accounts` exists with expected columns and RLS enabled.
- Supabase policy audit confirms select, insert and update policies all bind `user_id` to `auth.uid()`.
- Migration/policy update tool returned success.
- GitHub Actions CI launched for latest commit `a7009148b7b79bd1c3ea9133fdec4e301492bf99`, run `51622012865`; at time of this record jobs were queued, no pass/fail yet.
- PR #93 remains draft/open; no merge or production deployment.

## Next gate still pending
1. CI checks complete and pass; fix any failures before proceeding.
2. Validate profile save/read under two authenticated accounts, including cross-account denial.
3. Verify native routes against Render staging. Current Render service `ekhaya-digital-staging` auto-deploys `main`, so feature branch is not currently live there.
4. Stage the feature branch only through an approved safe Render staging configuration, then smoke test dashboard, Discover, Convert, Grow, Insights and merchant/storefront regressions.
5. Keep production untouched and do not merge PR until acceptance criteria pass.
