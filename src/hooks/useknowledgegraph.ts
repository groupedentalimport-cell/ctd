// =============================================================================
// Knowledge Graph Hook [M12]
// =============================================================================

import { useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  buildKnowledgeGraph,
  persistGraph,
  type KnowledgeGraph,
} from '@/lib/knowledge';

export function useKnowledgeGraph(projectId: string | undefined) {
  const { tenantId } = useAuth();
  const [graph, setGraph] = useState<KnowledgeGraph | null>(null);
  const [loading, setLoading] = useState(false);

  const loadGraph = useCallback(async () => {
    if (!projectId || !tenantId) return;

    setLoading(true);
    const g = await buildKnowledgeGraph(projectId, tenantId);
    setGraph(g);
    setLoading(false);
  }, [projectId, tenantId]);

  const refreshAndPersist = useCallback(async () => {
    if (!projectId || !tenantId) return;

    setLoading(true);
    const g = await buildKnowledgeGraph(projectId, tenantId);
    setGraph(g);

    // Persist to Storage
    try {
      await persistGraph(tenantId, projectId, g);
    } catch (err) {
      console.error('Failed to persist knowledge graph:', err);
    }

    setLoading(false);
  }, [projectId, tenantId]);

  return {
    graph,
    loading,
    loadGraph,
    refreshAndPersist,
  };
}
