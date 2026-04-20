// =============================================================================
// LLM Provider Abstraction — [M24]
// =============================================================================

export interface ExtractionItem {
  ctd_section: string;
  field_key: string;
  extracted_value: string;
  confidence: number;
  source_context: string;
}

export interface ExtractionResult {
  extractions: ExtractionItem[];
  model: string;
  tokens_used?: number;
}

export interface ConflictItem {
  field_key: string;
  ctd_section: string;
  values: Array<{
    value: string;
    source_document: string;
    confidence: number;
  }>;
  severity: 'identical' | 'warning' | 'blocking';
}

export interface ConflictResult {
  conflicts: ConflictItem[];
}

export interface LLMProvider {
  readonly name: string;
  extractFromDocument(content: string, prompt: string): Promise<ExtractionResult>;
  detectConflicts(extractions: ExtractionItem[]): Promise<ConflictResult>;
}
