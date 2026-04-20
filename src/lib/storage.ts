// =============================================================================
// Supabase Storage helpers [M04]
// =============================================================================

import { supabase } from './supabase';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

export interface UploadResult {
  path: string;
  error: string | null;
}

/**
 * Upload a file to the 'documents' bucket.
 * Path convention: /{tenant_id}/{project_id}/{filename}
 */
export async function uploadFile(
  file: File,
  tenantId: string,
  projectId: string
): Promise<UploadResult> {
  // Validate size
  if (file.size > MAX_FILE_SIZE) {
    return { path: '', error: `File exceeds 50 MB limit (${(file.size / 1024 / 1024).toFixed(1)} MB)` };
  }

  // Build path
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const timestamp = Date.now();
  const filePath = `${tenantId}/${projectId}/${timestamp}_${safeName}`;

  const { error } = await supabase.storage
    .from('documents')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    return { path: '', error: error.message };
  }

  return { path: filePath, error: null };
}

/**
 * Get a temporary signed URL for a stored document.
 */
export async function getSignedUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from('documents')
    .createSignedUrl(path, 3600); // 1 hour

  if (error) {
    console.error('Signed URL error:', error.message);
    return null;
  }

  return data.signedUrl;
}

/**
 * Delete a file from storage.
 */
export async function deleteFile(path: string): Promise<boolean> {
  const { error } = await supabase.storage.from('documents').remove([path]);
  return !error;
}
