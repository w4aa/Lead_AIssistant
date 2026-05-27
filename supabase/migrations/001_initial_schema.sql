-- ============================================================
-- Lead AIssistant — Phase 1 Schema
-- Multi-tenant with Row-Level Security
-- Company-layer ONLY (no personal data)
-- ============================================================

-- Tenants (workspaces)
CREATE TABLE IF NOT EXISTS tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  settings JSONB DEFAULT '{}',
  llm_api_key_encrypted TEXT, -- tenant's own API key (encrypted at rest)
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Tenant membership
CREATE TABLE IF NOT EXISTS tenant_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(tenant_id, user_id)
);

-- Selling Propositions (configs)
CREATE TABLE IF NOT EXISTS selling_propositions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  offering TEXT NOT NULL,
  icp TEXT NOT NULL,
  discovery_terms TEXT[] DEFAULT '{}',
  target_segments TEXT[] DEFAULT '{}',
  buying_signals JSONB DEFAULT '[]',
  disqualifiers TEXT[] DEFAULT '{}',
  scoring_rubric JSONB DEFAULT '{}',
  research_questions TEXT[] DEFAULT '{}',
  report_template_id TEXT DEFAULT 'default',
  catalog JSONB DEFAULT '[]',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Companies (company-layer ONLY — no personal data)
CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  proposition_id UUID REFERENCES selling_propositions(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  legal_form TEXT,
  vat_piva TEXT,
  website TEXT,
  address TEXT,
  region TEXT,
  sub_sector TEXT,
  public_email TEXT,
  phone TEXT,
  social_links TEXT[] DEFAULT '{}',
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('csv_import', 'google_places', 'manual')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'researching', 'scored', 'error')),
  score NUMERIC(5,2),
  classification TEXT CHECK (classification IN ('hot', 'qualified', 'low_fit', 'disqualified')),
  report JSONB,
  raw_research JSONB,
  google_place_id TEXT,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Research provenance log — every page we fetch gets logged
CREATE TABLE IF NOT EXISTS research_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  title TEXT,
  content_hash TEXT,
  content_snippet TEXT,
  fetched_at TIMESTAMPTZ DEFAULT now(),
  status_code INT,
  error TEXT
);

-- Jobs (background processing queue)
CREATE TABLE IF NOT EXISTS jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  proposition_id UUID NOT NULL REFERENCES selling_propositions(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('research', 'discovery', 'import')),
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'completed', 'failed')),
  total_items INT DEFAULT 0,
  completed_items INT DEFAULT 0,
  failed_items INT DEFAULT 0,
  error TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- PERSON LAYER (Phase 3 — tables created empty, never populated)
-- Kept physically separate per Hard Rule #7
-- ============================================================
CREATE TABLE IF NOT EXISTS persons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id) ON DELETE SET NULL,
  -- Phase 3 columns will go here
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX idx_tenant_members_user ON tenant_members(user_id);
CREATE INDEX idx_tenant_members_tenant ON tenant_members(tenant_id);
CREATE INDEX idx_companies_tenant ON companies(tenant_id);
CREATE INDEX idx_companies_proposition ON companies(proposition_id);
CREATE INDEX idx_companies_status ON companies(status);
CREATE INDEX idx_companies_score ON companies(score DESC NULLS LAST);
CREATE INDEX idx_selling_propositions_tenant ON selling_propositions(tenant_id);
CREATE INDEX idx_research_sources_company ON research_sources(company_id);
CREATE INDEX idx_jobs_tenant ON jobs(tenant_id);
CREATE INDEX idx_jobs_status ON jobs(status);

-- ============================================================
-- ROW-LEVEL SECURITY — multi-tenant isolation
-- A user can only see data belonging to tenants they are a member of.
-- ============================================================
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE selling_propositions ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE research_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE persons ENABLE ROW LEVEL SECURITY;

-- Helper: returns tenant IDs the current user belongs to
CREATE OR REPLACE FUNCTION user_tenant_ids()
RETURNS SETOF UUID
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT tenant_id FROM tenant_members WHERE user_id = auth.uid()
$$;

-- Tenants: see only your own tenants
CREATE POLICY tenant_isolation ON tenants
  FOR ALL USING (id IN (SELECT user_tenant_ids()));

-- Tenant members: see only membership rows for your tenants
CREATE POLICY member_isolation ON tenant_members
  FOR ALL USING (tenant_id IN (SELECT user_tenant_ids()));

-- Selling propositions: tenant-scoped
CREATE POLICY proposition_isolation ON selling_propositions
  FOR ALL USING (tenant_id IN (SELECT user_tenant_ids()));

-- Companies: tenant-scoped
CREATE POLICY company_isolation ON companies
  FOR ALL USING (tenant_id IN (SELECT user_tenant_ids()));

-- Research sources: tenant-scoped
CREATE POLICY source_isolation ON research_sources
  FOR ALL USING (tenant_id IN (SELECT user_tenant_ids()));

-- Jobs: tenant-scoped
CREATE POLICY job_isolation ON jobs
  FOR ALL USING (tenant_id IN (SELECT user_tenant_ids()));

-- Persons: tenant-scoped (table empty in Phase 1)
CREATE POLICY person_isolation ON persons
  FOR ALL USING (tenant_id IN (SELECT user_tenant_ids()));

-- Allow users to insert into tenants (to create their workspace)
CREATE POLICY tenant_insert ON tenants
  FOR INSERT WITH CHECK (owner_id = auth.uid());

-- Allow users to insert themselves as members
CREATE POLICY member_insert ON tenant_members
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- ============================================================
-- AUTO-UPDATE updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tenants_updated_at BEFORE UPDATE ON tenants
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER propositions_updated_at BEFORE UPDATE ON selling_propositions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER companies_updated_at BEFORE UPDATE ON companies
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER jobs_updated_at BEFORE UPDATE ON jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
