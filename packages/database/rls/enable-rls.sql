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
ALTER TABLE "client_contact" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "contract" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "project" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "checklist_group" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "checklist_item" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "project_file" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "project_comment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "access_group" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "member_access_profile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "crm_lead" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "crm_opportunity" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "crm_activity" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "client_portal_account" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "client_magic_link" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "client_portal_session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "project_required_document" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "project_installment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "project_tag" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "project_type" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "project_service" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "project_tag_link" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "project_service_link" ENABLE ROW LEVEL SECURITY;

-- ─── Revoke direct access from anon and authenticated roles ─────────────────

REVOKE ALL ON "user" FROM anon, authenticated;
REVOKE ALL ON "session" FROM anon, authenticated;
REVOKE ALL ON "account" FROM anon, authenticated;
REVOKE ALL ON "verification" FROM anon, authenticated;
REVOKE ALL ON "organization" FROM anon, authenticated;
REVOKE ALL ON "member" FROM anon, authenticated;
REVOKE ALL ON "invitation" FROM anon, authenticated;
REVOKE ALL ON "client" FROM anon, authenticated;
REVOKE ALL ON "client_contact" FROM anon, authenticated;
REVOKE ALL ON "contract" FROM anon, authenticated;
REVOKE ALL ON "project" FROM anon, authenticated;
REVOKE ALL ON "checklist_group" FROM anon, authenticated;
REVOKE ALL ON "checklist_item" FROM anon, authenticated;
REVOKE ALL ON "project_file" FROM anon, authenticated;
REVOKE ALL ON "project_comment" FROM anon, authenticated;
REVOKE ALL ON "access_group" FROM anon, authenticated;
REVOKE ALL ON "member_access_profile" FROM anon, authenticated;
REVOKE ALL ON "crm_lead" FROM anon, authenticated;
REVOKE ALL ON "crm_opportunity" FROM anon, authenticated;
REVOKE ALL ON "crm_activity" FROM anon, authenticated;
REVOKE ALL ON "client_portal_account" FROM anon, authenticated;
REVOKE ALL ON "client_magic_link" FROM anon, authenticated;
REVOKE ALL ON "client_portal_session" FROM anon, authenticated;
REVOKE ALL ON "project_required_document" FROM anon, authenticated;
REVOKE ALL ON "project_installment" FROM anon, authenticated;
REVOKE ALL ON "project_tag" FROM anon, authenticated;
REVOKE ALL ON "project_type" FROM anon, authenticated;
REVOKE ALL ON "project_service" FROM anon, authenticated;
REVOKE ALL ON "project_tag_link" FROM anon, authenticated;
REVOKE ALL ON "project_service_link" FROM anon, authenticated;

COMMIT;
