# Platform owner support and verified handover review

Reviewed 2026-12-17 against PR #49 and the existing demo claim workflow.

## Existing handover (do not duplicate)
The earlier demo username/verified claim migration already implements `claim_demo_store_after_email_verification()`. It checks the authenticated user and verified non-demo email, locks the pending username claim row, transfers `stores.owner_user_id`, promotes membership to owner, creates/updates profile, marks username claimed and registry converted, removes temporary account_type metadata, provisions the free plan idempotently, and records a claim audit event.

Existing isolated acceptance test `tests/migrations/demo-store-acceptance.sql` checks the verified claim result: ownership, converted registry, owner membership, profile, free subscription, and no longer resolvable temporary username. Existing demo CI applies and replays that migration and executes the acceptance script.

## Remaining owner platform integration
- The owner overview RPC reads all stores, including converted customer-owned stores, so the directory should retain visibility after transfer (once owner/admin role and migration are actually enabled).
- Store support RPC checks the admin role at database level, returns limited store metadata and records an access reason.
- Support page now uses a POST server action and action state; reason is no longer put in the URL and GET refresh does not repeat the audited RPC.
- No production role assignment or migration has occurred; actual owner login is still an acceptance gate.
- Owner overview currently includes owner email from auth.users in both all-store and merchant results. Before release, confirm this is a necessary platform support field and restrict returned contact data to only what owner support actually needs.

## Security/CI gates still needed
1. Isolated PostgreSQL migration replay and acceptance checks specifically for the new owner overview/support RPCs.
2. Explicit unauthenticated and non-admin RPC denial assertions.
3. Support audit: one row per explicit action; no reason in URL; refresh does not create another row.
4. Verify the platform owner account has the admin role in a controlled test, without touching production.
5. Review privacy/data minimization of all-store directory contact fields.
6. Run CI against the latest PR head; no workflow run was returned for latest support-action commits.
7. Keep PR draft/unmerged and avoid production migration, role assignment, or deployment until exact `APPROVE`.

This is an audit/acceptance checklist, not a claim of live readiness.
