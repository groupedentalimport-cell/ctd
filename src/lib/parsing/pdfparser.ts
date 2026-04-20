// =============================================================================
// PDF Parser [M09]
// Client-side: uses pdfjs-dist for text extraction
// In Edge Function: uses pdf-parse (Deno)
// =============================================================================

import type { ParseResult, ParsedDocument } from './types';
import { chunkText } from './chunker';

/**
 * Extract text from a PDF file using a simplified client-side approach.
 * For production, this runs inside a Supabase Edge Function with pdf-parse.
 *
 * Client-side fallback: extract raw text from PDF binary.
 */
export async function parsePDF(
  file: File,
  documentId: string
): Promise<ParseResult> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    // Convert to string for basic text extraction
    // This is a simplified approach — production uses pdf-parse in Edge Functions
    const decoder = new TextDecoder('utf-8', { fatal: false });
    const rawText > maxChars
    ) {
      chunks      } else {
        chunkStart = charOffset;
      }
      currentChunk += trimmed;
    }

    charOffset += para.length + 2;
  }

  // Final chunk
  if (currentChunk.trim().length > 0) {
    chunks.push({
      index: chunks.length,
      text: currentChunk.trim(),
      tokenEstimate: estimateTokens(currentChunk),
      startChar: chunkStart,
      endChar: chunkStart + currentChunk.length,
    });
  }

  // Re-index
  return chunks.map((c, i) => ({ ...c, index: i }));
}

/**
 * Chunk text from raw lines (for CSV, XLSX row-based data).
 */
export function chunkRows(rows: string[], maxRowsPerChunk = 100): ParsedChunk[] {
  const chunks: ParsedChunk[] = [];
  let currentRows: string[] = [];
  let charOffset = 0;
  let chunkStart = 0;

  for (let i = 0; i < rows.length; i++) {
    if = decoder.decode(uint (
      view.getUint32(i, true) === 0x06054b50 // EOCD signature
    ) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset === -1) {
    throw new Error('Not a valid ZIP file');
  }

  const centralDirOffset = view.getUint32(eocdOffset + 16, true);
  let offset = centralDirOffset;

  // Iterate central directory entries
  while (offset < eocdOffset) {
    if (view.getUint32(offset, true) !== 0x02014b50) break;

    const compressionMethod = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const localHeaderOffset = view.getUint32(offset + 42, true);
    const fileNameLength = view.getUint16(offset + 28, true);

    const fileName = new TextDecoder().decode(
      uint8.subarray(offset + 46, offset + 46 + fileNameLength)
    );

    if (fileName === 'word/document.xml') {
      // Read local file header
      const localCompressedSize = view.getUint32(localHeaderOffset + 18, true);
      const localFileNameLength = view.getUint16(localHeaderOffset + 26, true);
      const localExtraLength = view.getUint16(localHeaderOffset + 28, true);
      const dataStart =
        localHeaderOffset + 30 + localFileNameLength + localExtraLength;
      const compressedData = uint8.subarray(
        dataStart,
        dataStart + localCompressedSize
      );

      let xmlText: string;
      if (compressionMethod === 0) {
        // Stored (no compression)
        xmlText = new TextDecoder().decode(compressedData);
      } else if (compressionMethod === 8) {
        // Deflate
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        const reader = ds.readable.getReader();

        writer.write(compressedData);
        writer.close();

        const chunks: Uint8Array[] = [];
        let result = await reader.read();
        while (!result.done) {
          chunks.push(result.value);
          result = await reader.read();
        }

        const totalLength = chunks.reduce((s, c) => s + c.length, 0);
        const decompressed = new Uint8Array(totalLength);
        let pos = 0;
        for (const chunk of chunks) {
          decompressed.set(chunk, pos);
          pos += chunk.length;
        }

        xmlText = new TextDecoder().decode(decompressed);
      } else {
        throw new Error(`Unsupported compression method: ${compressionMethod}`);
      }

      return extractTextFromXmlString(xmlText);
    }

    offset += 46 + fileNameLength + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
  }

  throw new Error('word/document.xml not found in DOCX');
}

/**
 * Extract text from Office Open XML string.
 * Text nodes are in <w:t> elements.
 */
function extractTextFromXmlString(xml: string): string {
  const textParts: string[] = [];
  const regex = /<w:t[^>]*>([^<]*)<\/w:t>/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(xml)) !== null) {
    const text = match[1]
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'");

    if (text.trim()) {
      textParts.push(text);
    }
  }

  // Also handle paragraph breaks
  return textParts.join(' ').replace(/\s+/g, ' ');
}

function cleanDocxText(text: string): string {
  return text
    .replace(/\x00/g, '')
    .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/\.\s+/g, '.\n') // Add line breaks after sentences for better chunking
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
