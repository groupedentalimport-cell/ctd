-- =============================================================================
-- CTD Compiler Pro — Initial Schema [M00]
-- Multi-tenant SaaS with Row Level Security
-- =============================================================================

BEGIN;

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================================
-- HELPER FUNCTIONS
-- =============================================================================

-- Retrieve current tenant_id from JWT claims (set by Supabase custom access token hook)
CREATE OR REPLACE FUNCTION get_current_tenant_id()
RETURNS UUID
LANGUAGE sql STABLE
AS $$
  SELECT NULLIF(
    current_setting('request.jwt.claims', true)::jsonb ->> 'tenant_id', ''
  )::UUID;
$$;

-- Check if current user has a specific role (from JWT claims)
CREATE OR REPLACE FUNCTION has_role(required_role TEXT)
RETURNS BOOLEAN
LANGUAGE sql STABLE
AS $$
  SELECT (current_setting('request.jwt.claims', true)::jsonb ->> 'user_role') = required_role;
$$;

-- =============================================================================
-- 1. TENANTS
-- =============================================================================

CREATE TABLE tenants (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  llm_provider TEXT NOT NULL DEFAULT 'gemini',
  llm_api_key  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by  UUID
);

ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;

CREATE POLICY super_admin_read_tenants ON tenants
  FOR SELECT USING (has_role('super_admin'));

CREATE POLICY super_admin_insert_tenants ON tenants
  FOR INSERT WITH CHECK (has_role('super_admin'));

CREATE POLICY super_admin_update_tenants ON tenants
  FOR UPDATE USING (has_role('super_admin'));

-- =============================================================================
-- 2. PROFILES (extends auth.users)
-- =============================================================================

CREATE TABLE profiles (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  tenant_id  UUID REFERENCES tenants(id) ON DELETE CASCADE,
  full_name  TEXT NOT NULL DEFAULT '',
  role       TEXT NOT NULL DEFAULT 'redactor'
             CHECK (role IN ('super_admin', 'admin', 'approver', 'reviewer', 'redactor')),
  status     TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_profiles_tenant ON profiles(tenant_id);
CREATE INDEX idx_profiles_role   ON profiles(role);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- User reads own profile (needed during auth bootstrap before tenant_id is resolved)
CREATE POLICY self_read_profiles ON profiles
  FOR SELECT USING (auth.uid() = id);

-- User updates own profile
CREATE POLICY self_update_profiles ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Super admin reads all profiles
CREATE POLICY super_admin_read_profiles ON profiles
  FOR SELECT USING (has_role('super_admin'));

-- Super admin creates admin profiles
CREATE POLICY super_admin_insert_profiles ON profiles
  FOR INSERT WITH CHECK (has_role('super_admin'));

-- Tenant members read profiles within their tenant
CREATE POLICY tenant_read_profiles ON profiles
  FOR SELECT USING (tenant_id = get_current_tenant_id());

-- Tenant admin manages profiles within their tenant
CREATE POLICY admin_manage_profiles ON profiles
  FOR ALL USING (
    tenant_id = get_current_tenant_id()
    AND has_role('admin')
  );

-- Auto-create profile on auth.users insert
CREATE OR REPLACE FUNCTION create_profile_on_signup()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO profiles (id, full_name, role, tenant_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'redactor'),
    (NEW.raw_user_meta_data->>'tenant_id')::UUID
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_create_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION create_profile_on_signup();

-- =============================================================================
-- 3. PROJECTS
-- =============================================================================

CREATE TABLE projects (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name                TEXT NOT NULL,
  molecule_name       TEXT,
  ctd_type            TEXT CHECK (ctd_type IN ('M2', 'M3', 'M4', 'M5')),
  regulatory_authority TEXT CHECK (regulatory_authority IN ('EMA', 'FDA', 'ANSM', 'ASDP', 'other')),
  ctd_profile         JSONB,
  status              TEXT NOT NULL DEFAULT 'draft'
                      CHECK (status IN ('draft', 'in_review', 'approved', 'exported')),
  qc_report           JSONB,
  created_by          UUID REFERENCES profiles(id),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_projects_tenant ON projects(tenant_id);

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_projects ON projects
  FOR ALL USING (tenant_id = get_current_tenant_id());

-- =============================================================================
-- 4. DOCUMENTS
-- =============================================================================

CREATE TABLE documents (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id             UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  project_id            UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  file_name             TEXT NOT NULL,
  file_path             TEXT NOT NULL,
  file_type             TEXT CHECK (file_type IN ('pdf', 'docx', 'xlsx', 'csv', 'txt')),
  doc_category          TEXT CHECK (doc_category IN ('dmf','stability','coa','protocol','preclinical','csr','other')),
  doc_category_confirmed BOOLEAN NOT NULL DEFAULT false,
  file_hash             TEXT,
  status                TEXT NOT NULL DEFAULT 'uploaded'
                        CHECK (status IN ('uploaded', 'parsing', 'parsed', 'extracting', 'extracted', 'error')),
  uploaded_by           UUID REFERENCES profiles(id),
  uploaded_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_documents_tenant  ON documents(tenant_id);
CREATE INDEX idx_documents_project ON documents(project_id);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_documents ON documents
  FOR ALL USING (tenant_id = get_current_tenant_id());

-- =============================================================================
-- 5. EXTRACTIONS (LLM raw output)
-- =============================================================================

CREATE TABLE extractions (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id        UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  document_id      UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  project_id       UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  ctd_section      TEXT NOT NULL,
  field_key        TEXT NOT NULL,
  extracted_value  TEXT,
  source_page      INT,
  confidence_score NUMERIC(4,3) CHECK (confidence_score >= 0 AND confidence_score <= 1),
  llm_model        TEXT,
  extracted_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_extractions_tenant  ON extractions(tenant_id);
CREATE INDEX idx_extractions_project ON extractions(project_id);
CREATE INDEX idx_extractions_field   ON extractions(project_id, ctd_section, field_key);

ALTER TABLE extractions ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_extractions ON extractions
  FOR ALL USING (tenant_id = get_current_tenant_id());

-- =============================================================================
-- 6. CONFLICTS
-- =============================================================================

CREATE TABLE conflicts (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id     UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  project_id    UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  ctd_section   TEXT NOT NULL,
  field_key     TEXT NOT NULL,
  conflict_type TEXT NOT NULL CHECK (conflict_type IN ('identical', 'warning', 'blocking')),
  extraction_ids UUID[] NOT NULL DEFAULT '{}',
  resolved      BOOLEAN NOT NULL DEFAULT false,
  resolved_by   UUID REFERENCES profiles(id),
  resolved_at   TIMESTAMPTZ,
  chosen_extraction_id UUID REFERENCES extractions(id)
);

CREATE INDEX idx_conflicts_tenant  ON conflicts(tenant_id);
CREATE INDEX idx_conflicts_project ON conflicts(project_id);

ALTER TABLE conflicts ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_conflicts ON conflicts
  FOR ALL USING (tenant_id = get_current_tenant_id());

-- =============================================================================
-- 7. CTD FORM ENTRIES
-- =============================================================================

CREATE TABLE ctd_form_entries (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id            UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  project_id           UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  ctd_section          TEXT NOT NULL,
  field_key            TEXT NOT NULL,
  field_value          TEXT,
  source_extraction_id UUID REFERENCES extractions(id),
  entry_status         TEXT NOT NULL DEFAULT 'pending'
                       CHECK (entry_status IN ('pending', 'accepted', 'modified', 'rejected')),
  review_status        TEXT NOT NULL DEFAULT 'draft'
                       CHECK (review_status IN ('draft', 'submitted', 'reviewed', 'approved')),
  reviewed_by          UUID REFERENCES profiles(id),
  approved_by          UUID REFERENCES profiles(id),
  annotation           TEXT,
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ctd_entries_tenant  ON ctd_form_entries(tenant_id);
CREATE INDEX idx_ctd_entries_project ON ctd_form_entries(project_id);

ALTER TABLE ctd_form_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_ctd_entries ON ctd_form_entries
  FOR ALL USING (tenant_id = get_current_tenant_id());

-- =============================================================================
-- 8. AUDIT LOG
-- =============================================================================

CREATE TABLE audit_log (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id   UUID REFERENCES tenants(id) ON DELETE CASCADE,
  project_id  UUID,
  user_id     UUID REFERENCES profiles(id),
  action      TEXT NOT NULL CHECK (action IN ('create','update','delete','submit','review','approve','reject','export','login','resolve')),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('tenant','project','document','extraction','ctd_entry','conflict','user')),
  entity_id   UUID,
  old_value   JSONB,
  new_value   JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_tenant ON audit_log(tenant_id);
CREATE INDEX idx_audit_project ON audit_log(project_id);
CREATE INDEX idx_audit_user ON audit_log(user_id);
CREATE INDEX idx_audit_created ON audit_log(created_at);

ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Tenant members can read their audit log
CREATE POLICY tenant_read_audit ON audit_log
  FOR SELECT USING (tenant_id = get_current_tenant_id());

-- Super admin can read all audit logs
CREATE POLICY super_admin_read_audit ON audit_log
  FOR SELECT USING (has_role('super_admin'));

-- Service role inserts audit entries (used by Edge Functions)
CREATE POLICY service_insert_audit ON audit_log
  FOR INSERT WITH CHECK (true);

-- =============================================================================
-- 9. TENANT SETTINGS (for M05/M06 connectors)
-- =============================================================================

CREATE TABLE tenant_settings (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id  UUID NOT NULL UNIQUE REFERENCES tenants(id) ON DELETE CASCADE,
  settings   JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE tenant_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_settings ON tenant_settings
  FOR ALL USING (tenant_id = get_current_tenant_id());

-- =============================================================================
-- SEED DATA (development only — remove for production)
-- =============================================================================

-- Create a demo super admin user manually via Supabase Dashboard or CLI,
-- then their profile will be auto-created by the trigger.

COMMIT;
