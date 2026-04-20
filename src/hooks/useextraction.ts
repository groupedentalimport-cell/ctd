// =============================================================================
// Extraction Hook [M11]
// =============================================================================

import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { Extraction } from '@/types';

export function useExtraction(projectId: string | undefined) {
  const [extractions, setExtractions] = useState<Extraction[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchExtractions = useCallback(async () => {
    if (!projectId) return;

    setLoading(true);
    const { data, error } = await supabase
      .from('extractions')
      .select('*')
      .eq('project_id', projectId)
      .order('extracted_at', { ascending: false });

    if (!error && data) {
      setExtractions(data as Extraction[]);
    }
    setLoading(false);
  }, [projectId]);

  // Group extractions by section.field_key
  const grouped = extractions.reduce(
    (acc, ext) => {
      const key = `${ext.ctd_section}.${ext.field_key}`;
      if (!acc[key]) acc[key] = [];
      acc[key].push(ext);
      return acc;
    },
    {} as Record<string, Extraction[]>
  );

  return {
    extractions,
    grouped,
    loading,
    fetchExtractions,
  };
}
