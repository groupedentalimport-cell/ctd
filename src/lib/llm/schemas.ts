/**
 * Runtime validation schemas for LLM responses
 * Replace with Zod/Valibot for production-grade validation
 */

export interface ExtractionItem {
  ctd_section: string;
  field_key: string;
  extracted_value: string;
  confidence: number;
  source_context: string;
}

export interface ExtractionResponse {
  extractions: ExtractionItem[];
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

export interface ConflictResponse {
  conflicts: ConflictItem[];
}

/**
 * Basic runtime validator (replace with Zod in production)
 */
export function validateExtractionResponse(data: unknown): ExtractionResponse {
  if (!data || typeof data !== 'object' || !('extractions' in data)) {
    throw new Error('Invalid extraction response structure');
  }
  
  const response = data as { extractions: unknown };
  
  if (!Array.isArray(response.extractions)) {
    throw new Error('extractions must be an array');
  }

  // Basic field validation
  for (const item of response.extractions) {
    if (!item || typeof item !== 'object') continue;
    const ext = item as Record<string, unknown>;
    
    if (typeof ext.ctd_section !== 'string') {
      throw new Error('extraction missing ctd_section');
    }
    if (typeof ext.field_key !== 'string') {
      throw new Error('extraction missing field_key');
    }
    if (typeof ext.extracted_value !== 'string') {
      throw new Error('extraction missing extracted_value');
    }
    if (typeof ext.confidence === 'number' && (ext.confidence < 0 || ext.confidence > 1)) {
      throw new Error('confidence must be between 0 and 1');
    }
  }

  return response as ExtractionResponse;
}

export function validateConflictResponse(data: unknown): ConflictResponse {
  if (!data || typeof data !== 'object' || !('conflicts' in data)) {
    return { conflicts: [] };
  }
  
  const response = data as { conflicts: unknown };
  
  if (!Array.isArray(response.conflicts)) {
    return { conflicts: [] };
  }

  return response as ConflictResponse;
}