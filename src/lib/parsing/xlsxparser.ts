// =============================================================================
// XLSX / CSV Parser [M09]
// Parses spreadsheets into row-based text
// =============================================================================

import type { ParseResult, ParsedDocument } from './types';
import { chunkRows, estimateTokens } from './chunker';

/**
 * Parse an XLSX file.
 * XLSX is a ZIP containing XML worksheets.
 */
export async function parseXLSX(
  file: File,
  documentId: string
): Promise<ParseResult> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const rows = await extractXlsxRows(arrayBuffer);

    if (rows.length === 0) {
      return {
        success: false,
        error: 'No data found in XLSX file.',
      };
    }

    const fullText = rows.join('\n');
    const chunks = chunkRows(rows);
    const totalTokens = chunks.reduce((sum, c) => sum + c.tokenEstimate, 0);

    return {
      success: true,
      parsed: {
        documentId,
        fullText,
        chunks,
        totalTokens,
        parseMethod: 'xlsx',
        parsedAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    return {
      success: false,
      error: `XLSX parsing failed: ${err instanceof Error ? err.message : 'Unknown error'}`,
    };
  }
}

/**
 * Parse a CSV file.
 */
export async function parseCSV(
  file: File,
  documentId: string
): Promise<ParseResult> {
  try {
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim());

    if (lines.length === 0) {
      return {
        success: false,
        error: 'CSV file is empty.',
      };
    }

    // Format as table-like text with headers
    const headers = parseCSVLine(lines[0] ?? '');
    const rows: string[] = [`HEADERS: ${headers.join(' | ')}`];

    for (let i = 1; i < lines.length; i++) {
      const values = parseCSVLine(lines[i] ?? '');
      const rowText = headers
        .map((h, j) => `${h}: ${values[j] ?? ''}`)
        .join(' | ');
      rows.push(rowText);
    }

    const fullText = rows.join('\n');
    const chunks = chunkRows(rows);
    const totalTokens = chunks.reduce((sum, c) => sum + c.tokenEstimate, 0);

    return {
      success: true,
      parsed: {
        documentId,
        fullText,
        chunks,
        totalTokens,
        parseMethod: 'csv',
        parsedAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    return {
      success: false,
      error: `CSV parsing failed: ${err instanceof Error ? err.message : 'Unknown error'}`,
    };
  }
}

/**
 * Parse a TXT file.
 */
export async function parseTXT(
  file: File,
  documentId: string
): Promise<ParseResult> {
  try {
    const text = await file.text();

    if (!text.trim()) {
      return {
        success: false,
        error: 'Text file is empty.',
      };
    }

    const { chunkText: chunkFn } = await import('./chunker');
    const chunks = chunkFn(text);
    const totalTokens = chunks.reduce((sum, c) => sum + c.tokenEstimate, 0);

    return {
      success: true,
      parsed: {
        documentId,
        fullText: text,
        chunks,
        totalTokens,
        parseMethod: 'txt',
        parsedAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    return {
      success: false,
      error: `TXT parsing failed: ${err instanceof Error ? err.message : 'Unknown error'}`,
    };
  }
}

// =============================================================================
// XLSX ZIP Parsing
// =============================================================================

async function extractXlsxRows(buffer: ArrayBuffer): Promise<string[]> {
  const view = new DataView(buffer);
  const uint8 = new Uint8Array(buffer);

  // Find shared strings and first sheet
  let eocdOffset = -1;
  for (let i = buffer.byteLength - 22; i >= 0; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset === -1) throw new Error('Not a valid XLSX (ZIP) file');

  const centralDirOffset = view.getUint32(eocdOffset + 16, true);
  const files = new Map<string, Uint8Array>();
  let offset = centralDirOffset;

  // Read all ZIP entries
  while (offset < eocdOffset) {
    if (view.getUint32(offset, true) !== 0x02014b50) break;

    const fileNameLength = view.getUint16(offset + 28, true);
    const fileName = new TextDecoder().decode(
      uint8.subarray(offset + 46, offset + 46 + fileNameLength)
    );

    const localHeaderOffset = view.getUint32(offset + 42, true);
    const localFileNameLength = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLength = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localFileNameLength + localExtraLength;
    const compressedSize = view.getUint32(localHeaderOffset + 18, true);
    const compressionMethod = view.getUint16(localHeaderOffset + 8, true);

    let data: Uint8Array;
    const compressed = uint8.subarray(dataStart, dataStart + compressedSize);

    if (compressionMethod === 0) {
      data = compressed;
    } else if (compressionMethod === 8) {
      data = await inflate(compressed);
    } else {
      offset += 46 + fileNameLength + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
      continue;
    }

    files.set(fileName, data);
    offset += 46 + fileNameLength + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
  }

  // Parse shared strings
  const sharedStringsXml = files.get('xl/sharedStrings.xml');
  const sharedStrings = sharedStringsXml
    ? parseSharedStrings(new TextDecoder().decode(sharedStringsXml))
    : [];

  // Parse first worksheet
  const sheetXml = files.get('xl/worksheets/sheet1.xml');
  if (!sheetXml) throw new Error('No worksheet found in XLSX');

  const sheetText = new TextDecoder().decode(sheetXml);
  return extractSheetRows(sheetText, sharedStrings);
}

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  const reader = ds.readable.getReader();

  writer.write(data);
  writer.close();

  const chunks: Uint8Array[] = [];
  let result = await reader.read();
  while (!result.done) {
    chunks.push(result.value);
    result = await reader.read();
  }

  const totalLength = chunks.reduce((s, c) => s + c.length, 0);
  const output = new Uint8Array(totalLength);
  let pos = 0;
  for (const chunk of chunks) {
    output.set(chunk, pos);
    pos += chunk.length;
  }
  return output;
}

function parseSharedStrings(xml: string): string[] {
  const strings: string[] = [];
  const regex = /<t[^>]*>([^<]*)<\/t>/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(xml)) !== null) {
    strings.push(
      match[1]
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
    );
  }
  return strings;
}

function extractSheetRows(xml: string, sharedStrings: string[]): string[] {
  const rows: string[] = [];
  const rowRegex = /<row[^>]*>(.*?)<\/row>/gs;
  let rowMatch: RegExpExecArray | null;

  while ((rowMatch = rowRegex.exec(xml)) !== null) {
    const rowContent = rowMatch[1];
    const cells: string[] = [];
    const cellRegex = /<c[^>]*r="[A-Z]+(\d+)"[^>]*(?:t="s")?[^>]*>(?:<v>([^<]*)<\/v>)?/g;
    let cellMatch: RegExpExecArray | null;

    while ((cellMatch = cellRegex.exec(rowContent)) !== null) {
      const isSharedString = cellMatch[0].includes('t="s"');
      const value = cellMatch[2] ?? '';

      if (isSharedString && value) {
        const idx = parseInt(value, 10);
        cells.push(sharedStrings[idx] ?? '');
      } else {
        cells.push(value);
      }
    }

    if (cells.some((c) => c.trim())) {
      rows.push(cells.join(' | '));
    }
  }

  return rows;
}

// =============================================================================
// CSV Line Parser
// =============================================================================

function parseCSVLine(line: string): string[] {
  const values: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      values.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  values.push(current.trim());
  return values;
}
