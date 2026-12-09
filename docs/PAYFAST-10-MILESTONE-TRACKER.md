# PayFast 10-Milestone Tracker

**Project:** Ekhaya Hub  
**Repository:** `Luxolog/Ekhaya-ecommerce-`  
**Branch:** `feature/payfast-checkout-security-validated`  
**PR:** [#16](https://github.com/Luxolog/Ekhaya-ecommerce-/pull/16)  
**Current verified head:** `df34b825997a1c4b83d9dd9b5c679e197546fd0b`

## Status register

| # | Milestone | Status | Evidence / outstanding |
|---|---|---|---|
| 1 | Repository and implementation audit | PASS WITH FOLLOW-UP FINDINGS | `docs/PAYFAST-MILESTONE-01-AUDIT.md`; latest CI run 47674270090 passed. Findings M1-01 through M1-09 carried forward. |
| 2 | Payment lifecycle and state-machine hardening | PASS WITH FOLLOW-UP FINDINGS | Existing state guard, same-pending-attempt recovery, bounded PayFast initiation and ITN controls are implemented. Sandbox contradictory-event acceptance and full lifecycle tests remain. |
| 3 | PayFast ITN security audit | IN PROGRESS — SOURCE REVIEW COMPLETE | `docs/PAYFAST-MILESTONE-03-ITN-SECURITY.md`; ITN parser/signature/merchant/amount/provider validation reviewed; PayFast currency restricted to ZAR. Automated and sandbox tests remain. |
| 4 | Inventory reservation and concurrency | IN PROGRESS | `docs/PAYFAST-MILESTONE-04-INVENTORY-CONCURRENCY.md`; atomic stock deduction and reservation ledger verified by source review. Isolated database concurrency and rollback tests remain. |
| 5 | Automated payment and database tests | IN PROGRESS | `docs/PAYFAST-MILESTONE-05-AUTOMATED-TESTING.md`; five Node security-helper tests exist. API, payment lifecycle, database RPC and concurrency suites remain. |
| 6 | Fulfilment, notifications and reconciliation | IN PROGRESS | `docs/PAYFAST-MILESTONE-06-FULFILMENT-NOTIFICATIONS.md`; paid outbox dispatch is idempotent. Added notification processing leases and abandoned-job recovery. Worker/database tests and SMTP delivery evidence remain. |
| 7 | Checkout integration and customer experience | IN PROGRESS | `docs/PAYFAST-MILESTONE-07-CHECKOUT-UX.md`; order API now bounds JSON requests and hides raw DB errors. Terminal failed checkout no longer offers an invalid retry. End-to-end browser tests remain. |
| 8 | CI, migration and regression verification | PASS — CURRENT HEAD | `docs/PAYFAST-MILESTONE-08-CI-MIGRATION-REGRESSION.md`; run [47701812117](https://github.com/Luxolog/Ekhaya-ecommerce-/actions/runs/47701812117) passed on `df34b825997a1c4b83d9dd9b5c679e197546fd0b`: clean isolated Supabase migration reset, TypeScript check, unit tests and production build. |
| 9 | PayFast sandbox acceptance | BLOCKED — EXTERNAL AUTHORIZATION | Requires rotated sandbox credentials configured in the secure UI and separate authorization for an isolated publicly reachable callback environment. |
| 10 | Final security review and release readiness | NOT STARTED | Must use exact final commit and evidence; no production approval until critical blockers close. |

## Execution rules

- Allowed: source inspection, development changes, isolated local tests, documentation and commits to the existing feature branch.
- Not allowed: Vercel preview/production deployment, PR merge, hosted production DB writes/migrations, live PayFast transactions, production cron activation, paid infrastructure, or unrelated project changes.
- `PROCEED` authorizes development only.
- Do not mark an item passed without recorded evidence.
- Continue independent milestones if an external acceptance step is blocked.

## Latest verified baseline

- Commit: `df34b825997a1c4b83d9dd9b5c679e197546fd0b`
- CI: [47701812117 — success](https://github.com/Luxolog/Ekhaya-ecommerce-/actions/runs/47701812117)
- PR #16: open, draft, unmerged.
