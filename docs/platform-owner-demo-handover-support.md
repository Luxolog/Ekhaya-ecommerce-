# Ekhaya Hub Platform Owner, Demo Stores, Customer Handover & Support

## Owner account
- The platform owner identity is the verified account `luxolog@ekhayatech.co.za`.
- Assign platform-wide capabilities through a database-backed `profiles.platform_role = 'admin'` role (or the canonical existing role mechanism after schema audit); never rely on email string checks in UI alone.
- Owner must have normal merchant workspace access plus platform controls.
- Owner must not need a paid merchant subscription or store quota to create internal demos and customer-specific staging stores.

## Platform-owner capabilities
1. Create, configure, duplicate from approved clean templates, and maintain demo/customer staging stores.
2. View a central directory of all stores, with owner/customer, lifecycle state, published/draft/suspended state, setup readiness and last activity.
3. Open a store workspace for configuration and support, with every privileged access server-authorized and audited.
4. Generate private, expiring preview links for prospects; revoke links immediately.
5. Create customer handover workflow: invite/attach the customer's verified email/account, transfer store ownership only after verified acceptance, remove temporary demo credentials, and retain platform support role/access.
6. Keep an owner/support overview after handover; do not make platform owner the store's ordinary billing customer.
7. Provide support access to investigate/fix problems, with an audit trail and least-privilege permissions; support access must not expose one merchant's private customer/order data to another merchant.

## Customer separation and security
- Ordinary merchants can manage only stores they own or have explicit store membership on.
- Merchants cannot view the platform directory, other merchants' stores, orders, customer lists, private settings, gateway secrets, or account details.
- Owner-wide store reads and actions must be guarded by server-side role checks and secure database functions/RLS; hiding navigation is not authorization.
- Use an explicit support-access event/log for privileged store inspection or mutation, recording actor, store, reason, action and timestamp where feasible.
- Never share or store demo passwords in plaintext in the dashboard. Temporary passwords are shown only to the creator at creation and should be reset/claimed by the customer.
- Handover must not copy customer production secrets, orders, customer personal data, or payment credentials from demo templates.

## Acceptance criteria
- Login as `luxolog@ekhayatech.co.za`: owner/admin controls appear and are authorized server-side.
- Owner can create multiple demo stores without merchant subscription/quota restrictions.
- Owner can configure store, catalogue, design and preview before customer handover.
- Customer account sees only its assigned store(s), can claim and configure the store, and cannot access owner overview or unrelated stores.
- Owner retains a bird's-eye view and audited support access after handover.
- Ownership transfer is atomic/idempotent; retries cannot create duplicate memberships or leave an unowned store.
- Suspended/revoked demo access and private preview links stop working promptly.
- Tests cover owner, merchant, demo merchant, unverified customer, cross-tenant access, duplicate handover and support access audit.
- CI/build and isolated database migration replay pass before considering merge.

## Current audit findings (2026-12-17)
- Dashboard currently fetches stores owned by auth user and stores where the user is a member.
- Dashboard calls `list_demo_stores()`; demo manager relies on database RPC authorization.
- Demo creation and temporary username login workflows exist in the default branch.
- Private preview tokens are hashed, expire after seven days, and can be revoked.
- Demo login account is marked `demo_merchant`; demo stores remain private and publishing is controlled by platform.
- Existing PR #10 adds read-only admin overview gated by `profiles.platform_role = 'admin'`, but its migration is not applied and PR is unmerged.
- Existing demo-owner/account assignment and actual login access need isolated integration testing. Do not claim owner account configuration or live access until verified.

## Execution boundary
- This branch is for implementation and isolated CI only.
- No production role assignment, production migration, deployment, DNS change, paid upgrade, or customer account/password operation.
- Production changes require explicit owner approval using `APPROVE`.
