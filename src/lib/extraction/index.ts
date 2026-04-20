// =============================================================================
// Extraction Pipeline [M11] — Main Orchestrator
// =============================================================================

import { supabase } from '@/lib/supabase';
import { getLLMProvider } from '@/lib/llm';
import type { ExtractionItem } from '@/lib/llm/types';
import type { ParsedChunk } from '@/lib/parsing/types';
import type { DocCategory } from '@/types';
import { buildFullPrompt, buildSystemPrompt } from './prompts';
import { validateExtractions } from './nerValidator';
import { mapExtractionsToProfile } from './sectionMapper';
import type { ExtractionRun } from './types';
import type { CTDSectionProfile } from '@/types';

export type { ExtractionRun, ExtractionFieldResult } from './types';
export { validateExtractions, validateField } from './nerValidator';
export { mapExtractionsToProfile, groupExtractionsByField } from './sectionMapper';
export { buildExtractionPrompt, buildSystemPrompt, buildFullPrompt } from './prompts';

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;

/**
 * Run extraction on a single chunk with retry logic.
 */
async function extractChunkWithRetry(
  chunk: ParsedChunk,
  category: DocCategory | null,
  retryCount = 0
): Promise<ExtractionItem[]>m = getLL.pow(2, retryCount);
      await new Promise((resolve) => setTimeout(resolve, delay));
      return extractChunkWithRetry(chunk, category, retryCount + 1);
    }
    throw err;
  }
}

/**
 * Run full extraction pipeline on a document.
 *
 * Steps:
 * 1. Download parsed chunks from Storage
 * 2. Extract from each chunk via LLM
 * 3. Validate with NER
 * 4. Map to CTD profile
 * 5. Store in extractions table
 * 6. Return results
 */
export async function runExtraction(
  documentId: string,
  projectId: string,
  tenantId: string,
  category: DocCategory | null,
  profile: CTDSectionProfile,
  projectMoleculeName?: string
): Promise<ExtractionRun> {
  const run: ExtractionRun = {
    documentId,
    projectId,
    chunksProcessed: 0,
    totalChunks: 0,
    extractions: [],
    errors: [],
    startedAt: new Date().toISOString(),
  };

  try {
    // Update document status
    await supabase
      .from('documents')
      .update({ status: 'extracting' })
      .eq('id', documentId)
      .eq('tenant_id', tenantId);

    // Download parsed chunks
    const { data: parsedFile, error: downloadError } = await supabase.storage
      .from('parsed')
      .download(`${tenantId}/parsed/${documentId}.json`);

    if (downloadError || !parsedFile) {
      throw new Error('Parsed document not found. Run parsing first.');
    }

    const parsed = JSON.parse(await parsedFile.text()) as {
      chunks: ParsedChunk[];
    };

    run.totalChunks = parsed.chunks.length;

    // Extract from each chunk
    const allExtractions: ExtractionItem[] = [];

    for (const chunk of parsed.chunks) {
      try {
        const chunkExtractions = await extractChunkWithRetry(chunk, category);
        allExtractions.push(...chunkExtractions);
        run.chunksProcessed++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown extraction error';
        run.errors.push(`Chunk ${chunk.index}: ${msg}`);
      }
    }

    // NER Validation
    const validated = validateExtractions(allExtractions, projectMoleculeName);

    // Section Mapping
    const mappingResult = mapExtractionsToProfile(validated, profile);

    // Store extractions in database
    if (mappingResult.mapped.length > 0) {
      const insertData = mappingResult.mapped.map((ext) => ({
        tenant_id: tenantId,
        document_id: documentId,
        project_id: projectId,
        ctd_section: ext.ctd_section,
        field_key: ext.field_key,
        extracted_value: ext.extracted_value,
        source_page: null,
        confidence_score: ext.confidence,
        llm_model: getLLMProvider().name,
      }));

      const { error: insertError } = await supabase
        .from('extractions')
        .insert(insertData);

      if (insertError) {
        run.errors.push(`Database insert error: ${insertError.message}`);
      }
    }

    // Update document status
    const finalStatus = run.errors.length > 0 && run.chunksProcessed === 0 ? 'error' : 'extracted';
    await supabase
      .from('documents')
      .update({ status: finalStatus })
      .eq('id', documentId)
      .eq('tenant_id', tenantId);

    // Log ignored extractions
    for (const ignored of mappingResult.ignored) {
      run.errors.push(
        `Ignored: ${ignored.ctd_section}.${ignored.field_key} — ${ignored.reason}`
      );
    }

    run.extractions = mappingResult.mapped;
    run.completedAt = new Date().toISOString();

    return run;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    run.errors.push(msg);
    run.completedAt = new Date().toISOString();

    await supabase
      .from('documents')
      .update({ status: 'error' })
      .eq('id', documentId)
      .eq('tenant_id', tenantId);

    return run;
  }
}

/**
 * Run extraction on all pending documents for a project.
 */
export async function runProjectExtraction(
  projectId: string,
  tenantId: string,
  profile: CTDSectionProfile,
  moleculeName?: string
): Promise<ExtractionRun[]> {
  // Get all parsed, unconfirmed documents
  const { data: docs } = await supabase
    .from('documents')
    .select('*')
    .eq('project_id', projectId)
    .eq('tenant_id', tenantId)
    .eq('doc_category_confirmed', true)
    .in('status', ['parsed', 'uploaded']);

  if (!docs || docs.length === 0) return [];

  const runs: ExtractionRun[] = [];

  for (const doc of docs) {
    const run = await runExtraction(
      doc.id,
      projectId,
      tenantId,
      doc.doc_category as DocCategory | null,
      profile,
      moleculeName
    );
    runs.push(run);
  }

  return runs;
}
