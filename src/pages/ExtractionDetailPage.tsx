import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, Sparkles, Filter } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useExtraction } from '@/hooks/useExtraction';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ExtractionCard } from '@/components/extraction/ExtractionCard';
import { SectionMappingView } from '@/components/extraction/SectionMappingView';
import type { Document, CTDSectionProfile } from '@/types';
import { mapExtractionsToProfile } from '@/lib/extraction';
import type { ExtractionItem } from '@/lib/llm/types';

export function ExtractionDetailPage() {
  const { projectId, documentId } = useParams<{
    projectId: string;
    documentId: string;
  }>();
  const navigate = useNavigate();
  const { tenantId } = useAuth();

  const [document, setDocument] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [projectProfile, setProjectProfile] = useState<CTDSectionProfile | null>(null);

  const { extractions, grouped, fetchExtractions } = useExtraction(projectId);

  const load = useCallback(async () => {
    if (!documentId || !projectId) return;
    setLoading(true);

    const { data: doc } = await supabase
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .single();

    if (doc) setDocument(doc as unknown as Document);

    const { data: proj } = await supabase
      .from('projects')
      .select('ctd_profile')
      .eq('id', projectId)
      .single();

    if (proj?.ctd_profile) {
      setProjectProfile(proj.ctd_profile as unknown as CTDSectionProfile);
    }

    await fetchExtractions();
    setLoading(false);
  }, [documentId, projectId, fetchExtractions]);

  useEffect(() => {
    load();
  }, [load]);

  // Filter extractions for this document
  const docExtractions = extractions.filter(
    (e) => e.document_id === documentId
  );

  // Convert to ExtractionItem for mapping
  const extractionItems: ExtractionItem[] = docExtractions.map((e) => ({
    ctd_section: e.ctd_section,
    field_key: e.field_key,
    extracted_value: e.extracted_value ?? '',
    confidence: e.confidence_score ?? 0,
    source_context: '',
  }));

  // Map to profile
  const mappingResult = projectProfile
    ? mapExtractionsToProfile(extractionItems, projectProfile)
    : null;

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-navy-200 border-t-teal-600" />
      </div>
    );
  }

  if (!document) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-4">
        <p className="text-navy-500">Document not found.</p>
        <Button
          variant="secondary"
          onClick={() => navigate(`/projects/${projectId}/extractions`)}
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <Link
          to={`/projects/${projectId}/extractions`}
          className="mb-3 inline-flex items-center gap-1 text-sm text-navy-400 hover:text-navy-600"
" element={<Forgot        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to extractions
        </Link>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100">
            <FileText className="h-5 w-5 text-teal-600" />
          </div>
          <div>
            <h1 className="font-display text-2xl text-navy-900">
              {document.file_name}
            </h1>
            <div className="mt-1 flex items-center gap-2">
              <Badge variant="info">{document.doc_category ?? 'unclassified'}</Badge>
              <Badge
                variant={
                  document.status === 'extracted' ? 'success' : 'default'
                }
              >
                {document.status}
              </Badge>
              <span className="text-xs text-navy-400">
                {docExtractions.length} extraction{docExtractions.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Section mapping */}
      {mappingResult && (
        <Card>
          <CardHeader
            title="Section Mapping"
            subtitle="How extractions map to CTD profile sections"
          />
          <SectionMappingView
            mapped={mappingResult.mapped}
            ignored={mappingResult.ignored}
          />
        </Card>
      )}

      {/* Extraction results grouped by field */}
      <div className="space-y-4">
        <h3 className="font-display text-lg text-navy-900">
          Extracted Fields ({Object.keys(grouped).length})
        </h3>

        {Object.keys(grouped).length === 0 ? (
          <Card className="py-12 text-center">
            <Sparkles className="mx-auto h-10 w-10 text-navy-300" />
            <p className="mt-3 text-navy-500">
              No extractions found for this document.
            </p>
          </Card>
        ) : (
          Object.entries(grouped).map(([key, exts]) => {
            const [section, field] = key.split('.', 2);
            // Reconstruct remaining part of field key
            const fieldKey = key.replace(`${section}.`, '');

            return (
              <ExtractionCard
                key={key}
                sectionCode={section ?? ''}
                fieldKey={fieldKey}
                values={exts.map((e) => ({
                  value: e.extracted_value ?? '',
                  documentName: document.file_name,
                  documentCategory: document.doc_category ?? 'other',
                  confidence: e.confidence_score ?? 0,
                  sourceContext: '',
                  nerValid: true,
                  nerWarnings: [],
                  reliabilityScore: Math.round((e.confidence_score ?? 0) * 100),
                }))}
                bestValue={
                  exts.sort(
                    (a, b) =>
                      (b.confidence_score ?? 0) - (a.confidence_score ?? 0)
                  )[0]?.extracted_value ?? null
                }
                conflictStatus="none"
              />
            );
          })
        )}
      </div>
    </div'
      );
     >
  );
}
