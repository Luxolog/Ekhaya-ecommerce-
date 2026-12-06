# PayFast 10-Milestone Tracker

**Project:** Ekhaya Hub  
**Repository:** `Luxolog/Ekhaya-ecommerce-`  
**Branch:** `feature/payfast-checkout-security-validated`  
**PR:** [#16](https://github.com/Luxolog/Ekhaya-ecommerce-/pull/16)  
**Baseline commit:** `9fe1daf7de1415940db2f0387013fc53f19a547c`

## Status register

| # | Milestone | Status | Evidence / outstanding |
|---|---|---|---|
| 1 | Repository and implementation audit | PASS WITH FOLLOW-UP FINDINGS | `docs/PAYFAST-MILESTONE-01-AUDIT.md`; latest CI run 47674270090 passed. Findings M1-01 through M1-09 carried forward. |
| 2 | Payment lifecycle and state-machine hardening | IN PROGRESS — IMPLEMENTED, VALIDATION PENDING | `docs/PAYFAST-MILESTONE-02-LIFECYCLE.md`; added order-state guard/expiry serialization migration and bounded PayFast start request. CI run 47680545139 pending; behavioural tests remain Milestone 5. |
| 3 | PayFast ITN security audit | IN PROGRESS — SOURCE REVIEW COMPLETE | `docs/PAYFAST-MILESTONE-03-ITN-SECURITY.md`; ITN parser/signature/merchant/amount/provider validation reviewed; PayFast currency restricted to ZAR. Automated and sandbox tests remain. |
| 4 | Inventory reservation and concurrency | NOT STARTED | Review expiry and lock ordering; add concurrency evidence. |
| 5 | Automated payment and database tests | NOT STARTED | No test runner or dedicated lifecycle suite currently exists. |
| 6 | Fulfilment, notifications and reconciliation | NOT STARTED | Review queue claim recovery and two-stage dispatch/delivery dependency. |
| 7 | Checkout integration and customer experience | NOT STARTED | Review browser storage, return states, retry and error handling. |
| 8 | CI, migration and regression verification | NOT STARTED | Re-run full applicable CI after implementation changes. |
| 9 | PayFast sandbox acceptance | BLOCKED — EXTERNAL AUTHORIZATION | Requires rotated sandbox credentials configured in the secure UI and separate authorization for an isolated publicly reachable callback environment. |
| 10 | Final security review and release readiness | NOT STARTED | Must use exact final commit and evidence; no production approval until critical blockers close. |

## Execution rules

- Allowed: source inspection, development changes, isolated local tests, documentation and commits to the existing feature branch.
- Not allowed: Vercel preview/production deployment, PR merge, hosted production DB writes/migrations, live PayFast transactions, production cron activation, paid infrastructure, or unrelated project changes.
- `PROCEED` authorizes development only.
- Do not mark an item passed without recorded evidence.
- Continue independent milestones if an external acceptance step is blocked.

## Latest verified baseline

- Commit: `9fe1daf7de1415940db2f0387013fc53f19a547c`
- CI: [47674270090 — success](https://github.com/Luxolog/Ekhaya-ecommerce-/actions/runs/47674270090)
- PR #16: open, draft, unmerged.
