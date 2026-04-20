// =============================================================================
// Documents Hook [M07/M08]
// =============================================================================

import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import type { Document } from '@/types';

export function useDocuments(projectId: string | undefined) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchDocuments = useCallback(async () => {
    if (!projectId) return;

    setLoading(true);
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('project_id', projectId)
      .order('uploaded_at', { ascending: false });

    if (!error && data) {
      setDocuments(data as Document[]);
    }
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  // Check for duplicate hash within project
  const checkDuplicate = useCallback(
    async (hash: string): Promise<boolean> => {
      if (!projectId) return false;

      const { data } = await supabase
        .from('documents')
        .select('id, file_name')
        .eq('project_id', projectId)
        .eq('file_hash', hash)
        .maybeSingle();

      return !!data;
    },
    [projectId]
  );

  // Update document category
  const updateCategory = useCallback(
    async (
      docId: string,
      category: string,
      confirmed: boolean
    ): Promise<boolean> => {
      const { error } = await supabase
        .from('documents')
        .update({
          doc_category: category,
          doc_category_confirmed: confirmed,
        })
        .eq('id', docId);

      if (!error) {
        setDocuments((prev) =>
          prev.map((d) =>
            d.id === docId
              ? { ...d, doc_category: category as Document['doc_category'], doc_category_confirmed: confirmed }
              : d
          )
        );
      }

      return !error;
    },
    []
  );

  // Delete document
  const deleteDocument = useCallback(
    async (docId: string, filePath: string): Promise<boolean> => {
      // Delete from storage
      await supabase.storage.from('documents').remove([filePath]);

      // Delete from database
      const { error } = await supabase
        .from('documents')
        .delete()
        .eq('id', docId);

      if (!error) {
        setDocuments((prev) => prev.filter((d) => d.id !== docId));
      }

      return !error;
    },
    []
  );

  return {
    documents,
    loading,
    fetchDocuments,
    checkDuplicate,
    updateCategory,
    deleteDocument,
  };
}
