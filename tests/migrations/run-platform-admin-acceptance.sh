#!/usr/bin/env bash
set -euo pipefail

# Isolated PostgreSQL acceptance for the platform owner RPC migrations.
# Requires psql and a disposable local/test database URL in DATABASE_URL.
: "${DATABASE_URL:?Set DATABASE_URL to a disposable isolated test database}"

psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f tests/migrations/platform-admin-bootstrap.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/20261217170000_platform_admin_overview.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/20261217183000_platform_admin_audited_store_support.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f tests/migrations/platform-admin-acceptance.sql

# Replay both migrations to verify safe repeat application.
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/20261217170000_platform_admin_overview.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/20261217183000_platform_admin_audited_store_support.sql
