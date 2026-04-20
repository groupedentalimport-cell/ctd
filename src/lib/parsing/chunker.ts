// =============================================================================
// Text Chunker [M09]
// Splits text into overlapping chunks of ~4000 tokens
// =============================================================================

import type { ParsedChunk } from './types';
import { MAX_CHUNK_TOKENS, CHUNK_OVERLAP_TOKENS, CHARS_PER_TOKEN } from './types';

/**
 * Estimate token count from character count.
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

/**
 * Split text into overlapping chunks.
 *
 * Strategy:
 * 1. Split on paragraph boundaries (\n\n) first
 * 2. Accumulate paragraphs until chunk size limit
 * 3. Overlap by N tokens from previous chunk
 */
export function chunkText(text: string): ParsedChunk[] {
  if (!text || text.trim().length === 0) {
    return [];
  }

  const maxChars = MAX_CHUNK_TOKENS * CHARS_PER_TOKEN;
  const overlapChars = CHUNK_OVERLAP_TOKENS * CHARS_PER_TOKEN;

  // Split into paragraphs
  const paragraphs = text.split(/\n{2,}/);
  const chunks: ParsedChunk[] = [];

 (current  let currentChunk = '';
  let chunkStart = 0;
  let charOffset = 0;

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      charOffset += para.length + 2;
      continue;
    }

    // If adding this paragraph exceeds limit, finalize current chunk
    if (
      currentChunk.length > 0 &&
      currentChunk.length + trimmed.length + 2.push({
        index: chunks.length,
        text: currentChunk.trim(),
        tokenEstimate: estimateTokens(currentChunk),
        startChar: chunkStart,
        endChar: chunkStart + currentChunk.length,
      });

      // Start new chunk with overlap
      const overlapText = currentChunk.slice(-overlapChars);
      chunkStart = chunkStart + currentChunk.length - overlapChars;
      currentChunk = overlapText + '\n\n' + trimmed;
    } else {
      if (currentChunk.length > 0) {
        currentChunk += '\n\n';
Rows.length >= maxRowsPerChunk) {
      const text = currentRows.join('\n');
      chunks.push({
        index: chunks.length,
        text,
        tokenEstimate: estimateTokens(text),
        startChar: chunkStart,
        endChar: chunkStart + text.length,
      });

      // Overlap last 10 rows
      const overlap = currentRows.slice(-10);
      chunkStart = charOffset - overlap.join('\n').length;
      currentRows = [...overlap];
    }

    currentRows.push(rows[i]);
    charOffset += rows[i].length + 1;
  }

  if (currentRows.length > 0) {
    const text = currentRows.join('\n');
    chunks.push({
      index: chunks.length,
      text,
      tokenEstimate: estimateTokens(text),
      startChar: chunkStart,
      endChar: chunkStart + text.length,
    });
  }

  return chunks.map((c, i) => ({ ...c, index: i }));
}
