// =============================================================================
// Core Enums
// =============================================================================

export type UserRole = 'super_admin' | 'admin' | 'approver' | 'reviewer' | 'redactor';

export type TenantStatus = 'active' | 'suspended';

export type ProjectStatus = 'draft' | 'in_review' | 'approved' | 'exported';

export type CTDType = 'M2' | 'M3' | 'M4' | 'M5';

export type RegulatoryAuthority = 'EMA' | 'FDA' | 'ANSM' | 'ASDP' | 'other';

export type DocumentStatus = 'uploaded' | 'parsing' | 'parsed' | 'extracting' | 'extracted' | 'error';

export type DocCategory = 'dmf' | 'stability' | 'coa' | 'protocol' | 'preclinical' | 'csr' | 'other';

export type FileType = 'pdf' | 'docx' | 'xlsx' | 'csv' | 'txt';

export type EntryStatus = 'pending' | 'accepted' | 'modified' | 'rejected';

export type ReviewStatus = 'draft' | 'submitted' | 'reviewed' | 'approved';

export type ConflictType = 'identical' | 'warning' | 'blocking';

export type AuditAction = 'create' | 'update' | 'delete' | 'submit' | 'review' | 'approve' | 'reject' | 'export' | 'login' | 'resolve';

export type EntityType = 'tenant' | 'project' | 'document' | 'extraction' | 'ctd_entry' | 'conflict' | 'user';

// =============================================================================
// Database Models
// =============================================================================

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  status: TenantStatus;
  llm_provider: string;
  llm_api_key: string | null;
  created_at: string;
  created_by: string | null;
}

export interface Profile {
  id: string;
  tenant_id: string | null;
  full_name: string;
  role: UserRole;
  status: 'active' | 'suspended';
  created_at: string;
}

export interface Project {
  id: string;
  tenant_id: string;
  name: string;
  molecule_name: string | null;
  ctd_type: CTDType | null;
  regulatory_authority: RegulatoryAuthority | null;
  ctd_profile: CTDSectionProfile | null;
  status: ProjectStatus;
  qc_report: Record<string, unknown> | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Document {
  id: string;
  tenant_id: string;
  project_id: string;
  file_name: string;
  file_path: string;
  file_type: FileType;
  doc_category: DocCategory | null;
  doc_category_confirmed: boolean;
  file_hash: string | null;
  status: DocumentStatus;
  uploaded_by: string | null;
  uploaded_at: string;
}

export interface Extraction {
  id: string;
  tenant_id: string;
  document_id: string;
  project_id: string;
  ctd_section: string;
  field_key: string;
  extracted_value: string | null;
  source_page: number | null;
  confidence_score: number | null;
  llm_model: string | null;
  extracted_at: string;
}

export interface Conflict {
  id: string;
  tenant_id: string;
  project_id: string;
  ctd_section: string;
  field_key: string;
  conflict_type: ConflictType;
  extraction_ids: string[];
  resolved: boolean;
  resolved_by: string | null;
  resolved_at: string | null;
  chosen_extraction_id: string | null;
}

export interface CTDFormEntry {
  id: string;
  tenant_id: string;
  project_id: string;
  ctd_section: string;
  field_key: string;
  field_value: string | null;
  source_extraction_id: string | null;
  entry_status: EntryStatus;
  review_status: ReviewStatus;
  reviewed_by: string | null;
  approved_by: string | null;
  annotation: string | null;
  updated_at: string;
}

export interface AuditLogEntry {
  id: string;
  tenant_id: string | null;
  project_id: string | null;
  user_id: string | null;
  action: AuditAction;
  entity_type: EntityType;
  entity_id: string | null;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  created_at: string;
}

// =============================================================================
// CTD Structure Types
// =============================================================================

export interface CTDSectionProfile {
  ctd_type: CTDType;
  authority: RegulatoryAuthority;
  sections: CTDSection[];
}

export interface CTDSection {
  code: string;
  title: string;
  fields: CTDField[];
  subsections?: CTDSection[];
}

export interface CTDField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'textarea';
  required: boolean;
  options?: string[];
}

// =============================================================================
// Auth Types
// =============================================================================

export interface AuthState {
  user: AuthUser | null;
  profile: Profile | null;
  loading: boolean;
  initialized: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
}

// =============================================================================
// API Response Types
// =============================================================================

export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
}

export interface TenantWithStats extends Tenant {
  user_count: number;
  project_count: number;
}
