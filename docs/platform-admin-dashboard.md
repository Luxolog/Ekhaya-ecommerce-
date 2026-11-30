# Platform Admin Dashboard

## Scope
The first release is a read-only Ekhaya Hub platform overview for authenticated users whose `profiles.platform_role` is exactly `admin`.

## Included
- Server-side admin gate on `/dashboard/admin`.
- Metrics for merchants, stores, published/suspended stores and active/past-due subscriptions.
- Recent merchant directory with safe account, store and subscription summary fields.
- A SECURITY DEFINER RPC that checks `auth.uid()` against `profiles.platform_role = 'admin'` before returning any platform-wide data.
- No service-role key is used by the page or RPC caller.

## Database migration
Apply `supabase/migrations/20261130120000_platform_admin_overview.sql` to the dedicated Ekhaya Hub Supabase project before testing the page.

## Access
The route is available at `/dashboard/admin`. The user must be authenticated and have `profiles.platform_role = 'admin'`. Other signed-in users are redirected to their merchant dashboard. The RPC independently enforces the same role check; hiding a link or relying on the page check alone is not considered authorization.

## Deliberate exclusions
This release is read-only. It does not suspend stores, change merchant roles, alter subscription records, issue refunds, or display payment revenue. Those operations need separate audited server-side workflows and explicit review.
