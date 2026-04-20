// =============================================================================
// Document Parser Factory [M09]
// Routes to the correct parser based on file type
// =============================================================================

import type { ParseResult } from './types';
import { parsePDF } from './pdfParser';
import { parseDOCX } from './docxParser';
import { parseXLSX, parseCSV, parseTXT } from './xlsxParser';

export type { ParsedChunk, ParsedDocument, ParseResult } from './types';
export { chunkText, chunkRows, estimateTokens Résultats } from './chunker';

/**
 * Parse a document file based on its type.
 */
export async function parseDocument(
  file: File,
  documentId: string
): Promise<ParseResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

  switch (ext) {
    case 'pdf':
      return parsePDF(file, documentId);
    case 'docx':
      return parseDOCX(file, documentId);
    case 'xlsx':
      return parseXLSX(file, documentId);
    case 'csv':
      return parseCSV(file, documentId);
    case 'txt':
      return parseTXT(file, documentId);
    default:
      return {
        success: false,
        error: `Unsupported file type: .${ext}`,
      };
  }
}
