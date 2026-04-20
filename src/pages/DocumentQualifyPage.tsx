import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  FileSearch,
  Sparkles,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useAuditLog } from '@/hooks/useAuditLog';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { getLLMProvider } from '@/lib/llm';
import type { Document, DocCategory } from '@/types';

interface QualificationResult {
  suggested_category: DocCategory;
  confidence: number;
  reasoning: string;
}

const CATEGORY_OPTIONS: Array<{ value: DocCategory; label: string; description: string }> = [
  { value: 'dmf', label: 'Drug Master File', description: 'DMF or Active Substance Master File' },
  { value: 'stability', label: 'Stability Study', description: 'Stability data, ICH conditions, protocols' },
  { value: 'coa', label: 'Certificate of Analysis', description: 'CoA, batch analysis, specifications' },
  { value: 'protocol', label: 'Protocol', description: 'Study protocol, manufacturing protocol' },
  { value: 'preclinical', label: 'Preclinical Report', description: 'Toxicology, pharmacology, PK studies' },
  { value: 'csr', label: 'Clinical Study Report', description: 'CSR, clinical trial results' },
  { value: 'other', label: 'Other', description: 'Any document not fitting above categories' },
];

export function DocumentQualifyPage() {
  const { projectId, documentId } = useParams<{
    projectId: string;
    documentId: string;
  }>();
  const navigate = useNavigate();
  const { tenantId } = useAuth();
  const { log } = useAuditLog();

  const [document, setDocument] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [qualifying, setQualifying] = useState(false);

  // LLM suggestion
  const [suggestion, setSuggestion] = useState<QualificationResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  // User selection
  const [selectedCategory, setSelectedCategory] = useState<DocCategory | null>(null);

  const loadDocument = useCallback(async () => {
    if (!documentId) return;
    setLoading(true);

    const { data } = await supabase
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .single();

    if (data) {
      const doc = data as unknown as Document;
      setDocument(doc);
      setSelectedCategory(doc.doc_category ?? null);
    }

    setLoading(false);
  }, [documentId]);

  useEffect(() => {
    loadDocument();
  }, [loadDocument]);

  // Auto-analyze with LLM
  const analyzeDocument = useCallback(async () => {
    if (!document) return;

    setAnalyzing(true);

    try {
      // Download first chunk of parsed text
      const { data: parsedData } = await supabase.storage
        .from('parsed')
        .download(`${tenantId}/parsed/${document.id}.json`);

      let textPreview = document.file_name;

      if (parsedData) {
        try {
          const parsed = JSON.parse(await parsedData.text()) as { text?: string };
          textPreview = parsed.text?.slice(0, 2000) ?? document.file_name;
        } catch {
          textPreview = document.file_name;
        }
      }

      const llm = getLLMProvider();
      const result = await llm.extractFromDocument(
        textPreview,
        `Analyse ce document et détermine sa catégorie parmi: dmf, stability, coa, protocol, preclinical, csr, other.
Retourne UNIQUEMENT un JSON: {"suggested_category": "...", "confidence": 0.0-1.0, "reasoning": "..."}`
      );

      if (result.extractions.length > 0) {
        try {
          const parsed = JSON.parse(result.extractions[0].extracted_value) as QualificationResult;
          setSuggestion(parsed);
          if (parsed.confidence > 0.7) {
            setSelectedCategory(parsed.suggested_category);
          }
        } catch {
          // LLM didn't return valid JSON for classification
          setSuggestion(null);
        }
      }
    } catch (err) {
      console.error('Document analysis failed:', err);
    }

    setAnalyzing(false);
  }, [document, tenantId]);

  // Confirm qualification
  const handleConfirm = async () => {
    if (!document || !selectedCategory) return;
    setQualifying(true);

    const { error } = await supabase
      .from('documents')
      .update({
        doc_category: selectedCategory,
        doc_category_confirmed: true,
      })
      .eq('id', document.id);

    if (!error) {
      await log({
        action: 'update',
        entityType: 'document',
        entityId: document.id,
        projectId,
        oldValue: {
          doc_category: document.doc_category,
          doc_category_confirmed: document.doc_category_confirmed,
        },
        newValue: {
          doc_category: selectedCategory,
          doc_category_confirmed: true,
        },
      });

      navigate(`/projects/${projectId}/documents`);
    }

    setQualifying(false);
  };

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
          onClick={() => navigate(`/projects/${projectId}/documents`)}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to documents
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl animate-fade-in">
      {/* Header */}
      <div className="mb-6">
        <Link
          to={`/projects/${projectId}/documents`}
          className="mb-3 inline-flex items-center gap-1 text-sm text-navy-400 hover:text-navy-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to documents
        </Link>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100">
            <FileSearch className="h-5 w-5 text-teal-600" />
          </div>
          <div>
            <h1 className="font-display text-2xl text-navy-900">
              Qualify Document
            </h1>
            <p className="text-sm text-navy-500">{document.file_name}</p>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {/* Document info */}
        <Card>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-navy-400">File Name</p>
              <p className="mt-0.5 text-sm font-medium text-navy-800">
                {document.file_name}
              </p>
            </div>
            <div>
              <p className="text-xs text-navy-400">Type</p>
              <p className="mt-0.5 text-sm font-medium text-navy-800 uppercase">
                {document.file_type}
              </p>
            </div>
            <div>
              <p className="text-xs text-navy-400">Status</p>
              <Badge
                variant={
                  document.status === 'extracted'
                    ? 'success'
                    : document.status === 'error'
                    ? 'danger'
                    : 'default'
                }
              >
                {document.status}
              </Badge>
            </div>
          </div>
        </Card>

        {/* LLM Analysis */}
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg text-navy-900">
                AI Analysis
              </h3>
              <p className="text-sm text-navy-500">
                Let the AI suggest the document category.
              </p>
            </div>
            <Button
              variant="secondary"
              onClick={analyzeDocument}
              loading={analyzing}
            >
              <Sparkles className="h-4 w-4" />
              Analyze
            </Button>
          </div>

          {suggestion && (
            <div className="mt-4 rounded-lg border border-teal-200 bg-teal-50/50 p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-teal-100">
                  <Sparkles className="h-4 w-4 text-teal-600" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-teal-800">
                      Suggested:{' '}
                      {
                        CATEGORY_OPTIONS.find(
                          (c) => c.value === suggestion.suggested_category
                        )?.label
                      }
                    </span>
                    <Badge
                      variant={
                        suggestion.confidence > 0.8 ? 'success' : 'warning'
                      }
                    >
                      {Math.round(suggestion.confidence * 100)}% confidence
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-teal-700">
                    {suggestion.reasoning}
                  </p>
                </div>
              </div>
            </div>
          )}

          {!suggestion && !analyzing && (
            <p className="mt-3 text-sm text-navy-400">
              Click "Analyze" to get an AI-powered category suggestion.
            </p>
          )}
        </Card>

        {/* Category selection */}
        <Card>
          <h3 className="mb-4 font-display text-lg text-navy-900">
            Select Category
          </h3>

          <div className="space-y-2">
            {CATEGORY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setSelectedCategory(opt.value)}
                className={`
                  flex w-full items-center gap-4 rounded-lg border px-4 py-3
                  text-left transition-all duration-150
                  ${
                    selectedCategory === opt.value
                      ? 'border-teal-500 bg-teal-50/50 shadow-sm'
                      : 'border-navy-100 hover:border-navy-200 hover:bg-navy-50/50'
                  }
                `}
              >
                {/* Radio indicator */}
                <div
                  className={`
                    flex h-5 w-5 flex-shrink-0 items-center justify-center
                    rounded-full border-2 transition-colors
                    ${
                      selectedCategory === opt.value
                        ? 'border-teal-500'
                        : 'border-navy-300'
                    }
                  `}
                >
                  {selectedCategory === opt.value && (
                    <div className="h-2.5 w-2.5 rounded-full bg-teal-500" />
                  )}
                </div>

                <div>
                  <p
                    className={`text-sm font-medium ${
                      selectedCategory === opt.value
                        ? 'text-teal-700'
                        : 'text-navy-700'
                    }`}
                  >
                    {opt.label}
                  </p>
                  <p className="text-xs text-navy-400">{opt.description}</p>
                </div>

                {/* Show AI suggestion indicator */}
                {suggestion?.suggested_category === opt.value && (
                  <Badge variant="info" className="ml-auto">
                    AI suggested
                  </Badge>
                )}
              </button>
            ))}
          </div>
        </Card>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <Button
            variant="ghost"
            onClick={() => navigate(`/projects/${projectId}/documents`)}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            loading={qualifying}
            disabled={!selectedCategory}
          >
            <CheckCircle2 className="h-4 w-4" />
            Confirm & Qualify
          </Button>
        </div>
      </div>
    </div>
  );
}
