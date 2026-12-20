-- =============================================================================
-- Enable Row Level Security on all Atrium tables
-- =============================================================================
-- This script is IDEMPOTENT -- safe to run multiple times.
-- Every table in schema.prisma must be listed here (enforced by enable-rls.spec.ts).
-- =============================================================================

BEGIN;

-- ─── Enable RLS on every table ──────────────────────────────────────────────

ALTER TABLE "user" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "account" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "verification" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "organization" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "member" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "invitation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "client" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "contract" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "project" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "checklist_group" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "checklist_item" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "project_file" ENABLE ROW LEVEL SECURITY;

-- ─── Revoke direct access from anon and authenticated roles ─────────────────

REVOKE ALL ON "user" FROM anon, authenticated;
REVOKE ALL ON "session" FROM anon, authenticated;
REVOKE ALL ON "account" FROM anon, authenticated;
REVOKE ALL ON "verification" FROM anon, authenticated;
REVOKE ALL ON "organization" FROM anon, authenticated;
REVOKE ALL ON "member" FROM anon, authenticated;
REVOKE ALL ON "invitation" FROM anon, authenticated;
REVOKE ALL ON "client" FROM anon, authenticated;
REVOKE ALL ON "contract" FROM anon, authenticated;
REVOKE ALL ON "project" FROM anon, authenticated;
REVOKE ALL ON "checklist_group" FROM anon, authenticated;
REVOKE ALL ON "checklist_item" FROM anon, authenticated;
REVOKE ALL ON "project_file" FROM anon, authenticated;

COMMIT;
