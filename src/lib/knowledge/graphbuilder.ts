// =============================================================================
// Knowledge Graph Builder [M12]
// Aggregates all extractions into a unified field-level graph
// =============================================================================

import { supabase } from '@/lib/supabase';
import type { Extraction, Conflict, DocCategory } from '@/types';
import type {
  KnowledgeGraph,
  KnowledgeNode,
  KnowledgeValue,
  ReliabilityFactors,
} from './types';

// =============================================================================
// Reliability Scoring
// =============================================================================

const CATEGORY_SCORES: Record<string, number> = {
  dmf: 100,
  coa: 90,
  stability: 85,
  csr: 80,
  protocol: 70,
  preclinical: 65,
  other: 40,
};

/**
 * Calculate reliability score (0-100) for an extraction.
 */
export function calculateReliabilityScore(
  confidence: number,
  documentCategory: DocCategory | null,
  documentDate: string | null,
  isCoherent: boolean
): number {
  const factors: ReliabilityFactors = {
    llmConfidence: confidence * 100,
    documentCategory: CATEGORY_SCORES[documentCategory ?? 'other'] ?? 40,
    documentRecency: calculateRecencyScore(documentDate),
    crossSourceCoherence: isCoherent ? 100 : 0,
  };

  return Math.round(
    factors.llmConfidence * 0.4 +
    factors.documentCategory * 0.3 +
    factors.documentRecency * 0.2 +
    factors.crossSourceCoherence * 0.1
  );
}

function calculateRecencyScore(dateStr: string | null): number {
  if (!dateStr) return 50;

  const date = new Date(dateStr);
  const now = new Date();
  const ageDays = (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24);

  if (ageDays < 365) return 100;
  if (ageDays < 730) return 80;
  if (ageDays < 1825) return 60;
  return 30;
}

// =============================================================================
// Graph Builder
// =============================================================================

/**
 * Build the knowledge graph for a project.
 * Aggregates all extractions, conflicts, and form entries.
 */
export async function buildKnowledgeGraph(
  projectId: string,
  tenantId: string
): Promise<KnowledgeGraph> {
  // Fetch all extractions
  const { data: extractions } = await supabase
    .from('extractions')
    .select('*')
    .eq('project_id', projectId)
    .eq('tenant_id', tenantId);

  // Fetch all conflicts
  const { data: conflicts } = await supabase
    .from('conflicts')
    .select('*')
    .eq('project_id', projectId)
    .eq('tenant_id', tenantId);

  // Fetch all form entries
  const { data: entries } = await supabase
    .from('ctd_form_entries')
    .select('*')
    .eq('project_id', projectId)
    .eq('tenant_id', tenantId);

  // Fetch documents for metadata
  const { data: documents } = await supabase
    .from('documents')
    .select('id, file_name, doc_category, uploaded_at')
    .eq('project_id', projectId)
    .eq('tenant_id', tenantId);

  const docMap = new Map(
    (documents ?? []).map((d) => [d.id, d])
  );

  return buildGraphFromData(
    projectId,
    (extractions ?? []) as Extraction[],
    (conflicts ?? []) as Conflict[],
    entries ?? [],
    docMap
  );
}

/**
 * Build graph from raw data (testable without Supabase).
 */
export function buildGraphFromData(
  projectId: string,
  extractions: Extraction[],
  conflicts: Conflict[],
  entries: Array<{
    ctd_section: string;
    field_key: string;
    entry_status: string | null;
  }>,
  docMap: Map<string, { id: string; file_name: string; doc_category: string | null; uploaded_at: string }>
): KnowledgeGraph {
  const nodes = new Map<string, KnowledgeNode>();
  const sectionsCovered = new Set<string>();

  // Group extractions by field
  for (const ext of extractions) {
    const key = `${ext.ctd_section}.${ext.field_key}`;
    sectionsCovered.add(ext.ctd_section);

    const doc = docMap.get(ext.document_id);
    const isCoherent = true; // Will be updated when processing conflicts

    const reliabilityScore = calculateReliabilityScore(
      ext.confidence_score ?? 0,
      (doc?.doc_category as DocCategory | null) ?? null,
      doc?.uploaded_at ?? null,
      isCoherent
    );

    const kValue: KnowledgeValue = {
      value: ext.extracted_value ?? '',
      documentId: ext.document_id,
      documentName: doc?.file_name ?? 'Unknown',
      documentCategory: doc?.doc_category ?? 'other',
      confidence: ext.confidence_score ?? 0,
      sourceContext: '',
      nerValid: true,
      nerWarnings: [],
      reliabilityScore,
      extractionId: ext.id,
    };

    const existing = nodes.get(key);
    if (existing) {
      existing.values.push(kValue);
      // Update best value if this one is better
      if (reliabilityScore > existing.bestConfidence) {
        existing.bestValue = kValue.value;
        existing.bestConfidence = reliabilityScore;
      }
    } else {
      // Check if there's a form entry for this field
      const entry = entries.find(
        (e) => e.ctd_section === ext.ctd_section && e.field_key === ext.field_key
      );

      nodes.set(key, {
        fieldKey: ext.field_key,
        sectionCode: ext.ctd_section,
        values: [kValue],
        bestValue: kValue.value,
        bestConfidence: reliabilityScore,
        conflictStatus: 'none',
        entryStatus: entry?.entry_status ?? null,
      });
    }
  }

  // Apply conflict information
  for (const conflict of conflicts) {
    const key = `${conflict.ctd_section}.${conflict.field_key}`;
    const node = nodes.get(key);
    if (node) {
      node.conflictStatus = conflict.conflict_type as KnowledgeNode['conflictStatus'];

      // If conflict is resolved, mark chosen extraction
      if (conflict.resolved && conflict.chosen_extraction_id) {
        const chosen = node.values.find(
          (v) => v.extractionId === conflict.chosen_extraction_id
        );
        if (chosen) {
          node.bestValue = chosen.value;
          node.bestConfidence = chosen.reliabilityScore;
        }
      }
    }
  }

  // Calculate stats
  const fieldsWithValues = nodes.size;
  const fieldsWithConflicts = Array.from(nodes.values()).filter(
    (n) => n.conflictStatus !== 'none' && n.conflictStatus !== 'identical'
  ).length;

  return {
    projectId,
    nodes,
    generatedAt: new Date().toISOString(),
    stats: {
      totalFields: nodes.size,
      fieldsWithValues,
      fieldsWithConflicts,
      totalExtractions: extractions.length,
      sectionsCovered: Array.from(sectionsCovered).sort(),
    },
  };
}

/**
 * Serialize graph to JSON for Storage persistence.
 */
export function serializeGraph(graph: KnowledgeGraph): string {
  return JSON.stringify({
    projectId: graph.projectId,
    nodes: Array.from(graph.nodes.entries()).map(([key, node]) => ({
      key,
      ...node,
    })),
    generatedAt: graph.generatedAt,
    stats: graph.stats,
  });
}

/**
 * Deserialize graph from JSON.
 */
export function deserializeGraph(json: string): KnowledgeGraph {
  const data = JSON.parse(json) as {
    projectId: string;
    nodes: Array<{ key: string } & KnowledgeNode>;
    generatedAt: string;
    stats: KnowledgeGraph['stats'];
  };

  const nodes = new Map<string, KnowledgeNode>();
  for (const node of data.nodes) {
    const { key, ...rest } = node;
    nodes.set(key, rest);
  }

  return {
    projectId: data.projectId,
    nodes,
    generatedAt: data.generatedAt,
    stats: data.stats,
  };
}

/**
 * Persist graph to Supabase Storage.
 */
export async function persistGraph(
  tenantId: string,
  projectId: string,
  graph: KnowledgeGraph
): Promise<void> {
  const json = serializeGraph(graph);
  const path = `${tenantId}/${projectId}/knowledge-graph.json`;

  await supabase.storage
    .from('parsed')
    .upload(path, json, {
      upsert: true,
      contentType: 'application/json',
    });
}
