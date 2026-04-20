// =============================================================================
// Extraction Pipeline Hook [M09/M10/M11/M13/M12]
// Orchestrates the full parse → extract → validate → map → graph pipeline
// =============================================================================

import { useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useAuditLog } from '@/hooks/useAuditLog';
import { parseDocument } from '@/lib/parsing';
import { runExtraction } from '@/lib/extraction';
import { buildKnowledgeGraph, persistGraph } from '@/lib/knowledge';
import { supabase } from '@/lib/supabase';
import type { CTDSectionProfile, DocCategory } from '@/types';
import type { ExtractionRun } from '@/lib/extraction/types';

export interface PipelineStatus {
  stage: 'idle' | 'parsing' | 'extracting' | 'validating' | 'mapping' | 'graph' | 'complete' | 'error';
  documentId: string | null;
  message: string;
  progress: number; // 0-100
  errors: string[];
}

export function useExtractionPipeline() {
  const { tenantId } = useAuth();
  const { log } = useAuditLog();

  const [status, setStatus] = useState<PipelineStatus>({
    stage: 'idle',
    documentId: null,
    message: '',
    progress: 0,
    errors: [],
  });

  const [lastRun, setLastRun] = useState<ExtractionRun | null>(null);

  /**
   * Run the full pipeline on a single document:
   * Parse → Extract → Validate → Map → Update Graph
   */
  const runPipeline = useCallback(
    async (
      file: File,
      documentId: string,
      projectId: string,
      category: DocCategory | null,
      profile: CTDSectionProfile,
      moleculeName?: string
    ): Promise<ExtractionRun | null> => {
      if (!tenantId) return null;

      try {
        // Stage 1: Parse
        setStatus({
          stage: 'parsing',
          documentId,
          message: `Parsing ${file.name}...`,
          progress: 10,
          errors: [],
        });

        await supabase
          .from('documents')
          .update({ status: 'parsing' })
          .eq('id', documentId);

        const parseResult = await parseDocument(file, documentId);

        if (!parseResult.success || !parseResult.parsed) {
          setStatus({
            stage: 'error',
            documentId,
            message: `Parsing failed: ${parseResult.error}`,
            progress: 10,
            errors: [parseResult.error ?? 'Unknown parse error'],
          });

          await supabase
            .from('documents')
            .update({ status: 'error' })
            .eq('id', documentId);

          return null;
        }

        // Store parsed text in Storage
        const parsedPath = `${tenantId}/parsed/${documentId}.json`;
        await supabase.storage
          .from('parsed')
          .upload(parsedPath, JSON.stringify(parseResult.parsed), {
            upsert: true,
            contentType: 'application/json',
         (run);
      }

 });

        await supabase
          .from('documents')
          .update({ status: 'parsed' })
          .eq('id', documentId);

        await log({
          action: 'update',
          entityType: 'document',
          entityId: documentId,
          projectId,
          newValue: {
            status: 'parsed',
            chunks: parseResult.parsed.chunks.length,
            tokens: parseResult.parsed.totalTokens,
          },
        });

        // Stage 2: Extract
        setStatus({
          stage: 'extracting',
          documentId,
          message: `Extracting from ${parseResult.parsed.chunks.length} chunks...`,
          progress: 30,
          errors: [],
        });

        const run = await runExtraction(
          documentId,
          projectId,
          tenantId,
          category,
          profile,
          moleculeName
        );

        // Stage 3: NER Validation (already done inside runExtraction)
        setStatus({
          stage: 'validating',
          documentId,
          message: `Validated ${run.extractions.length} extractions`,
          progress: 70,
          errors: run.errors,
        });

        // Stage 4: Section Mapping (already done inside runExtraction)
        setStatus({
          stage: 'mapping',
          documentId,
          message: `Mapped to CTD sections`,
          progress: 85,
          errors: run.errors,
        });

        // Stage 5: Update Knowledge Graph
        setStatus({
          stage: 'graph',
          documentId,
          message: 'Updating knowledge graph...',
          progress: 90,
          errors: run.errors,
        });

        const graph = await buildKnowledgeGraph(projectId, tenantId);
        await persistGraph(tenantId, projectId, graph);

        await log({
          action: 'update',
          entityType: 'document',
          entityId: documentId,
          projectId,
          newValue: {
            status: 'extracted',
            extraction_count: run.extractions.length,
            errors: run.errors.length,
          },
        });

        // Complete
        setStatus({
          stage: 'complete',
          documentId,
          message: `Extracted ${run.extractions.length} fields from ${run.chunksProcessed}/${run.totalChunks} chunks`,
          progress: 100,
          errors: run.errors,
        });

        setLastRun(run);
        return run;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Pipeline error';
        setStatus({
          stage: 'error',
          documentId,
          message: msg,
          progress: 0,
          errors: [msg],
        });

        await supabase
          .from('documents')
          .update({ status: 'error' })
          .eq('id', documentId);

        return null;
      }
    },
    [tenantId, log]
  );

  /**
   * Run pipeline on all pending documents for a project.
   */
  const runProjectPipeline = useCallback(
    async (
      projectId: string,
      documents: Array<{
        id: string;
        file_name: string;
        file_path: string;
        file_type: string;
        doc_category: string | null;
        doc_category_confirmed: boolean;
      }>,
      profile: CTDSectionProfile,
      moleculeName?: string
    ): Promise<ExtractionRun[]> => {
      if (!tenantId) return [];

      const pending = documents.filter(
        (d) =>
          d.doc_category_confirmed &&
          (d as { status?: string }).status !== 'extracted'
      );

      const runs: ExtractionRun[] = [];

      for (let i = 0; i < pending.length; i++) {
        const doc = pending[i]!;

        setStatus({
          stage: 'extracting',
          documentId: doc.id,
          message: `Processing ${i + 1}/${pending.length}: ${doc.file_name}`,
          progress: Math.round((i / pending.length) * 100),
          errors: [],
        });

        // Download file from Storage
        const { data: fileData } = await supabase.storage
          .from('documents')
          .download(doc.file_path);

        if (!fileData) continue;

        const file = new File([fileData], doc.file_name, {
          type: `application/${doc.file_type}`,
        });

        const run = await runPipeline(
          file,
          doc.id,
          projectId,
          doc.doc_category as DocCategory | null,
          profile,
          moleculeName
        );

        if (run) runs.push      return        <div>
          <div className="flex items-center gap-2">
            <code className="rounded bg-navy-50 px-2 py-0.5 text-xs font-medium text-navy-600">
              {sectionCode}
            </code>
            <span className="text-sm font-medium text-navy-800">{fieldKey}</span>
          </div>
          <p className="mt-1 text-xs text-navy-400">
            {values.length} value{values.length > 1 ? 's' : ''} found
          </p>
        </div>

        {hasConflict && (
          <Badge variant={conflictStatus === 'blocking' ? 'danger' : 'warning'}>
            {conflictStatus === 'blocking' ? 'Blocking conflict' : 'Warning'}
          </Badge>
        )}
      </div>

      {/* Best value highlight */}
      {bestValue && (
        <div className="mb-4 rounded-lg border border-teal-200 bg-teal-50/50 px-4 py-3">
          <p className="text-xs font-medium text-teal-600">Best value</p>
          <p className="mt-0.5 text-sm font-medium text-teal-900">{bestValue}</p>
        </div>
      )}

      {/* Values list */}
      <div className="space-y-3">
        {values.map((val, i) => (
          <div
            key={i}
            className={`
              flex items-start gap-4 rounded-lg border px-4 py-3
              transition-all
              ${
                val.value === bestValue
                  ? 'border-teal-300 bg-teal-50/30'
                  : 'border-navy-100 bg-white'
              }
            `}
          >
            {/* Value content */}
            <div className="min-w-0 flex-1">
              <p className="text-sm text-navy-800">{val.value}</p>

              {/* Source */}
              <div className="mt-1.5 flex items-center gap-3 text-xs text-navy-400">
                <span className="flex items-center gap-1">
                  <FileText className="h-3 w-3" />
                  {val.documentName}
                </span>
                <Badge variant="neutral" className="text-[10px]">
                  {val.documentCategory}
                </Badge>
              </div>

              {/* Source context */}
              {val.sourceContext && (
                <p className="mt-1 line-clamp-2 text-xs italic text-navy-400">
                  "{val.sourceContext}"
                </p>
              )}
            </div>

            {/* Metrics */}
            <div className="flex flex-col items-end gap-2">
              <ConfidenceMeter value={val.confidence * 100} size="sm" />
              <NerValidationBadge
                valid={val.nerValid}
                warnings={val.nerWarnings}
                compact
              />
              <span className="font-mono text-[10px] text-navy-400">
                Score: {val.reliabilityScore}
              </span>

              {onSelectValue && (
                <button
                  onClick={() => onSelectValue(val.value, i)}
                  className="text-xs font-medium text-teal-600 hover:text-teal-700"
                >
                  Select
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
