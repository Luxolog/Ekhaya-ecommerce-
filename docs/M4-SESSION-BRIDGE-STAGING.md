# Elevate session bridge — staging configuration

This bridge is a short-lived (60 seconds), opaque, one-use code. Digital only mints it for a verified authenticated Supabase session; the DB stores only its SHA-256 hash. Elevate must redeem server-to-server, atomically consume the row, and set its own HttpOnly/Secure/SameSite=Lax Supabase session cookies. Never accept email or user_id from the browser as identity.

Required Render staging env:
- Digital: NEXT_PUBLIC_APP_URL (Digital staging origin), ELEVATE_APP_URL (Elevate staging origin), existing SUPABASE_SECRET_KEY and NEXT_PUBLIC_SUPABASE_URL.
- Elevate: same Supabase project URL + publishable/anon key, SUPABASE_SECRET_KEY, ELEVATE_BRIDGE_SHARED_SECRET (server-only, random 32+ bytes).
- Redemption endpoint must validate shared-secret auth, hash the opaque code, atomically mark it consumed before returning session tokens, reject expired/used codes, and never log request bodies or token values.

This commit adds the issuer and protected storage. Redemption/cookie issuance in Elevate and staging two-account acceptance are separate required gates; do not mark M4 accepted until those pass.
