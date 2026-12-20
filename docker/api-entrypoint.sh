#!/bin/sh
set -e

export DIRECT_URL="${DIRECT_URL:-$DATABASE_URL}"
MIGRATION_URL="${DIRECT_URL:-$DATABASE_URL}"

# Ensure pg_trgm extension exists before pushing schema
DATABASE_URL="$MIGRATION_URL" bun run ./packages/database/scripts/ensure-extensions.ts

echo "Running database schema sync..."
DATABASE_URL="$MIGRATION_URL" bunx prisma db push --schema=./packages/database/prisma/schema.prisma --skip-generate --accept-data-loss
echo "Database ready."

if [ "${SUPABASE}" = "true" ]; then
  echo "Applying Row Level Security..."
  DATABASE_URL="$MIGRATION_URL" bun run ./packages/database/scripts/apply-rls.ts
  echo "RLS applied."
fi

exec bun run start:prod
