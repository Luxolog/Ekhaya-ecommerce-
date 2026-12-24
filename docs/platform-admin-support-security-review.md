# Platform admin support access security review

Reviewed against PR #49 on 2026-12-17.

## Confirmed implementation
- Both owner RPCs perform database-side authentication and `profiles.platform_role = 'admin'` authorization.
- Store support RPC limits returned fields and writes an audit row.
- Audit table has RLS enabled, direct authenticated write access revoked, and admin-only read policy.
- PR #49 is draft and unmerged. No production migration or role assignment has occurred.

## Release blocker: reason in URL / GET replay
The support page currently redirects to `?viewed=1&reason=...` and calls the audited support RPC during the subsequent page render (GET). This can leak support reasons into browser history, request logs, referrer context, or screenshots; refreshing/reopening the URL can also create additional audit rows.

## Required remediation
1. Keep the reason in a POST/server-action request body; never place it in the URL.
2. Call the audited RPC only from that POST action.
3. Return the limited store overview as server-action result/state, or use a short-lived server-side support session whose opaque identifier is not reusable and whose data is not exposed in query parameters.
4. Make refresh/navigation render a neutral page without re-triggering the audited RPC.
5. Ensure failed RPC calls do not display store details and that the database remains the final authorization gate.
6. Add automated checks for:
   - reason absent from URL and rendered links;
   - one audit event per explicit support action;
   - refresh does not create another audit event;
   - unauthenticated and non-admin callers are denied at RPC level;
   - merchant A cannot use support access to inspect merchant B's private customer/order/payment data;
   - migration applies twice cleanly in isolated CI.

## Release gates still outstanding
- Isolated tests specifically for the two new platform-admin RPC/migrations (existing demo/analytics smoke tests are not sufficient).
- Verify actual owner account role and login only in a controlled test; no live role assignment has been made.
- Verify verified customer claim/handover is idempotent and leaves owner support visibility intact.
- Review data minimization for owner overview fields, including auth email exposure.
- No merge, production migration, or deployment until explicit approval using `APPROVE`.
