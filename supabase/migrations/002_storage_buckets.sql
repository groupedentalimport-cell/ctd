-- =============================================================================
-- CTD Compiler Pro — Storage Buckets [M04]
-- =============================================================================

BEGIN;

-- Documents bucket: raw uploads
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documents',
  'documents',
  false,
  52428800, -- 50 MB
  ARRAY[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv',
    'text/plain'
  ]
)
ON CONFLICT (id) DO NOTHING;

-- Parsed documents bucket: extracted text JSON
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES (
  'parsed',
  'parsed',
  false,
  104857600 -- 100 MB
)
ON CONFLICT (id) DO NOTHING;

-- Exports bucket: generated CTD PDFs
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES (
  'exports',
  'exports',
  false,
  104857600 -- 100 MB
)
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- Storage RLS Policies
-- =============================================================================

-- Users can upload to their own tenant folder
CREATE POLICY tenant_upload_documents ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = get_current_tenant_id()::text
  );

CREATE POLICY tenant_read_documents ON storage.objects
  FOR SELECT USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = get_current_tenant_id()::text
  );

CREATE POLICY tenant_delete_documents ON storage.objects
  FOR DELETE USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = get_current_tenant_id()::text
  );

-- Parsed files
CREATE POLICY tenant_read_parsed ON storage.objects
  FOR SELECT USING (
    bucket_id = 'parsed'
    AND (storage.foldername(name))[1] = get_current_tenant_id()::text
  );

CREATE POLICY tenant_write_parsed ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'parsed'
    AND (storage.foldername(name))[1] = get_current_tenant_id()::text
  );

-- Exports
CREATE POLICY tenant_read_exports ON storage.objects
  FOR SELECT USING (
    bucket_id = 'exports'
    AND (storage.foldername(name))[1] = get_current_tenant_id()::text
  );

CREATE POLICY tenant_write_exports ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'exports'
    AND (storage.foldername(name))[1] = get_current_tenant_id()::text
  );

COMMIT;
