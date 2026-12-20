#!/bin/sh
set -e

echo "=== Satyr Starting ==="

if [ -z "${DATABASE_URL}" ]; then
  echo "FATAL: DATABASE_URL is required."
  exit 1
fi

if [ -z "${WEB_URL}" ]; then
  echo "WARNING: WEB_URL is not set. Sign-in may fail with \"Invalid origin\"."
fi

if [ -z "${API_URL}" ] && [ -n "${WEB_URL}" ]; then
  export API_URL="${WEB_URL}"
fi

# Ensure DIRECT_URL is set (Prisma schema references it; falls back to DATABASE_URL)
export DIRECT_URL="${DIRECT_URL:-$DATABASE_URL}"

cd /app

# Wait for PostgreSQL to accept connections (up to 30 attempts)
echo "Waiting for PostgreSQL..."
DB_READY=false
for i in $(seq 1 30); do
  if DATABASE_URL="$DIRECT_URL" bun -e '
    const { PrismaClient } = require("./packages/database/node_modules/@prisma/client");
    const prisma = new PrismaClient();
    prisma.$queryRawUnsafe("SELECT 1").then(() => prisma.$disconnect()).then(() => process.exit(0)).catch(() => process.exit(1));
  ' >/dev/null 2>&1; then
    DB_READY=true
    echo "PostgreSQL ready (took ${i}s)"
    break
  fi
  sleep 1
done

if [ "$DB_READY" != "true" ]; then
  echo "WARNING: PostgreSQL did not respond in 30s; attempting schema sync anyway..."
fi

if [ "${SKIP_DB_PUSH}" = "true" ]; then
  echo "Skipping database schema push (SKIP_DB_PUSH=true)"
else
  MIGRATION_URL="${DIRECT_URL:-$DATABASE_URL}"

  DATABASE_URL="$MIGRATION_URL" bun run ./packages/database/scripts/ensure-extensions.ts

  echo "Syncing database schema..."
  DATABASE_URL="$MIGRATION_URL" ./packages/database/node_modules/.bin/prisma db push --schema=./packages/database/prisma/schema.prisma --skip-generate --accept-data-loss
  echo "Database schema synced."

  if [ "${SUPABASE}" = "true" ]; then
    echo "Applying Row Level Security..."
    DATABASE_URL="$MIGRATION_URL" bun run ./packages/database/scripts/apply-rls.ts
    echo "RLS applied."
  fi
fi

# Start NestJS API in background
echo "Starting API server on :3001..."
cd /app/apps/api
PORT=3001 node -e "
process.on('uncaughtException', (e) => { console.error('API UNCAUGHT:', e.stack || e); process.exit(1); });
process.on('unhandledRejection', (e) => { console.error('API UNHANDLED REJECTION:', e?.stack || e); process.exit(1); });
try { require('./dist/main'); }
catch(e) { console.error('API FATAL:', e.stack || e); process.exit(1); }
" &
API_PID=$!

# Start Next.js in background
echo "Starting Web server on :3000..."
cd /app
INTERNAL_API_URL="${INTERNAL_API_URL:-http://127.0.0.1:3001}" HOSTNAME=127.0.0.1 PORT=3000 node apps/web/server.js &
WEB_PID=$!

cleanup() {
  kill $API_PID $WEB_PID 2>/dev/null || true
  wait $API_PID $WEB_PID 2>/dev/null || true
}
trap cleanup TERM INT

echo "Waiting for API..."
for i in $(seq 1 30); do
  if ! kill -0 $API_PID 2>/dev/null; then
    echo "API failed to start. Check logs above."
    break
  fi
  if node -e "fetch('http://127.0.0.1:3001/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))" >/dev/null 2>&1; then
    echo "API ready (took ${i}s)"
    break
  fi
  sleep 1
done

echo "Starting reverse proxy on :8080..."
exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile
