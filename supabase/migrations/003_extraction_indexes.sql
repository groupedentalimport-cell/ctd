-- =============================================================================
-- CTD Compiler Pro — Extraction Performance Indexes [M11/M12]
-- =============================================================================
BEGIN;

-- Composite index for knowledge graph queries: project + section + field
CREATE INDEX IF NOT EXISTS idx_extractions_proj_section_field
  ON extractions (project_id, ctd_section, field_key);

-- Index for document-based extraction lookup
CREATE INDEX IF NOT EXISTS idx_extractions_doc
  ON extractions (document_id);

-- Index for conflict resolution queries
CREATE INDEX IF NOT EXISTS idx_conflicts_unresolved
  ON conflicts (project_id, resolved)
  WHERE resolved = false;

-- Index for CTD form entry status queries
CREATE INDEX IF NOT EXISTS idx_ctd_entries_proj_status
  ON ctd_form_entries (project_id, ctd_section, entry_status);

-- GIN index on extraction_ids array in conflicts
CREATE INDEX IF NOT EXISTS idx_conflicts_extraction_ids
  ON conflicts USING GIN (extraction_ids);

-- Partial index for documents pending extraction
CREATE INDEX IF NOT EXISTS idx_documents_pending
  ON documents (project_id, status)
  WHERE status IN ('uploaded', 'parsed');

COMMIT;