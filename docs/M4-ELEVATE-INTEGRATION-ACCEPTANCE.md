# M4 — Elevate integration, navigation & context

**Status: execution register opened; acceptance is not yet complete.**  
**Scope:** Ekhaya Digital multi-merchant platform + Ekhaya Elevate workspace only.  
**Environment:** staging only; Render for Ekhaya Digital. No production promotion, DNS changes, or live data migration without explicit `APPROVE`.

## Goal

Make Elevate a first-class, authenticated workspace inside Ekhaya Digital—not a disconnected product link or separate merchant foundation. Digital remains the commerce/platform identity and Elevate remains its visibility-and-growth workspace. Inganathi is one merchant pilot, not the integration scope.

## Current baseline observed

- Digital merchant dashboard already renders an **Elevate Workspace** section and links to `/dashboard/elevate`.
- Elevate has a separate Next.js application/repository and a standalone homepage/workspace foundation.
- Digital includes an Elevate prospects integration API with signed requests and prospect-to-account/store conversion flow.
- The current repository baseline does not, by itself, prove shared authenticated session, workspace deep-linking, context handoff, or runtime tenant authorization across the two products.

## Acceptance gates

### M4.1 — One identity and secure session
- A verified Digital account opens Elevate without a second signup or avoidable second login.
- Elevate resolves the same authenticated account; no identity is inferred from email-only query parameters.
- Session handoff uses a short-lived, signed, audience-bound exchange or a proven shared auth/session design. Secrets remain server-side.
- Logout, expired session, unverified email, and revoked access behave predictably.
- No service-role or privileged DB credential reaches the browser.

### M4.2 — Workspace navigation
- Dashboard navigation exposes Elevate as a core workspace destination.
- Elevate workspace has a clear return-to-Ekhaya-Digital action.
- Discover, Convert, Grow, Insights navigation stays inside Elevate and retains account/workspace context.
- Direct/deep links, refresh, browser back, and mobile layout work without redirect loops.
- Store/commerce routes remain intact; no duplicate dashboard navigation is introduced.

### M4.3 — Account and merchant context
- Elevate is available to eligible Digital accounts even when they have no store.
- When a merchant has one or more stores, the user can choose the active store/context; the choice is explicit and visible.
- Account-wide Elevate insights remain distinct from store-specific analysis.
- Context is resolved server-side and checked against owner/member authorization on every protected request.
- Changing URL/query context cannot expose another merchant's records, stores, leads, analytics, or generated work.

### M4.4 — Integrated workspace experience
- Elevate landing/workspace is presented within the Digital journey with consistent product identity and navigation.
- Discover, Convert, Grow, Insights modules are reachable from one workspace shell.
- Useful empty states explain setup and next action; no fake metrics, invented audit scores, or fabricated results.
- Elevate outputs can link back to the relevant Digital store, prospect, or merchant action where applicable.

### M4.5 — Test and release evidence
- Automated tests cover session handoff, unverified/expired sessions, deep links, context switching, and tenant-isolation denial.
- Staging E2E covers Digital login → Elevate → module navigation → return to Digital.
- Two independent merchant accounts are used to prove no cross-tenant leakage.
- CI passes; Render staging deploy is verified at the expected commit; runtime checks and evidence are recorded.
- Production remains untouched.

## Execution sequence

1. Inspect and select the existing Elevate auth integration branch/work already present; do not duplicate or revert it.
2. Define and implement the secure session/context bridge in the owning repositories.
3. Integrate the Digital dashboard navigation and Elevate workspace shell/deep links.
4. Add account/store context resolution and authorization tests.
5. Run CI and staging E2E with two merchant accounts; fix failures.
6. Record commit, PRs, Render deployment, runtime evidence, remaining blockers, and acceptance result.

## Current completion evidence

| Gate | Status |
|---|---|
| Existing dashboard Elevate entry | Present in source; runtime behavior not re-tested here |
| Separate Elevate app/workspace foundation | Present in source |
| Shared authenticated session | Not verified |
| Workspace deep-link + return navigation | Not verified |
| Account/store context handoff | Not verified |
| Tenant isolation across Elevate data | Not verified |
| Discover / Convert / Grow / Insights integrated shell | Not verified |
| Two-account staging E2E | Not run |
| M4 acceptance | **OPEN** |

This register is an execution contract, not a claim that M4 is implemented or accepted.