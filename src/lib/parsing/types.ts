// =============================================================================
// Document Parsing Types [M09]
// =============================================================================

export interface ParsedChunk {
  index: number;
  text: string;
  tokenEstimate: number;
  startChar: number;
  endChar: number;
}

export interface ParsedDocument {
  documentId: string;
  fullText: string;
  chunks: ParsedChunk[];
  totalTokens: number;
  pageCount?: number;
  parseMethod: 'pdf' | 'docx' | 'xlsx' | 'csv' | 'txt';
  parsedAt: string;
}

export interface ParseResult {
  success_section_field
  ON extractions (project: boolean;
  parsed?: ParsedDocument;
  error?: string;
}

export const MAX_CHUNK_TOKENS = 4000;
export const CHUNK_OVERLAP_TOKENS = 200;
export const CHARS_PER_TOKEN = 4; // rough approximation
