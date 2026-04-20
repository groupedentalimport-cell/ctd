// =============================================================================
// Knowledge Graph Types [M12]
// =============================================================================

export interface KnowledgeNode {
  fieldKey: string;
  sectionCode: string;
  values: KnowledgeValue[];
  bestValue: string | null;
  bestConfidence: number;
  conflictStatus: 'none' | 'identical' | 'warning' | 'blocking';
  entryStatus: string | null;
}

export interface KnowledgeValue {
  value: string;
  documentId: string;
  documentName: string;
  documentCategory: string;
  confidence: number;
  sourceContext: string;
  nerValid: boolean;
  nerWarnings: string[];
  reliabilityScore: number;
  extractionId: string;
}

export interface KnowledgeGraph {
  projectId: string;
  nodes: Map<string, KnowledgeNode>;
  generatedAt: string;
  stats: {
    totalFields: number;
    fieldsWithValues: number;
    fieldsWithConflicts: number;
    totalExtractions: number;
    sectionsCovered: string[];
  };
}

export interface ReliabilityFactors {
  llmConfidence: number;       // 40%
  documentCategory: number;    // 30%
  documentRecency: number;     // 20%
  crossSourceCoherence: number; // 10%
}
