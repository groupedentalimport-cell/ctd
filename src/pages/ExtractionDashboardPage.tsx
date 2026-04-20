import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  RefreshCw,
  Sparkles,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ChevronRight,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useDocuments } from '@/hooks/useDocuments';
import { useKnowledgeGraph } from '@/hooks/useKnowledgeGraph';
import { useExtractionPipeline } from '@/hooks/useExtractionPipeline';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/upload/ProgressBar';
import { KnowledgeGraphView } from '@/components/knowledge/KnowledgeGraphView';
import { DocCategoryBadge } from '@/components/documents/DocCategoryBadge';
import { DocStatusBadge } from '@/components/documents/DocStatusBadge';
import type { Project, CTDSectionProfile } from '@/types';

export function ExtractionDashboardPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { tenantId, role } = useAuth();

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);

  const { documents, fetchDocuments } = useDocuments(projectId);
  const { graph, loadGraph } = useKnowledgeGraph(projectId);
  const { status, runPipeline, runProjectPipeline, resetStatus } =
    useExtractionPipeline();

  const loadProject = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);

    const { data } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single();

    if (data) setProject(data as unknown as Project);
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    loadProject();
    loadGraph();
  }, [loadProject, loadGraph]);

  // Run extraction on single document
  const handleExtractDocument = async (docId: string) => {
    if (!project || !tenantId) return;

    const doc = documents.find((d) => d.id === docId);
    if (!doc) return;

    // Download file
    const { data: fileData } = await supabase.storage
      .from('documents')
      .download(doc.file_path);

    if (!fileData) return;

    const file = new File([fileData], doc.file_name, {
      type: `application/${doc.file_type}`,
    });

    const profile = project.ctd_profile as unknown as CTDSectionProfile;

    await runPipeline(
      file,
      doc.id,
      projectId!,
      doc.doc_category,
      profile,
      project.molecule_name ?? undefined
    );

    await fetchDocuments();
    await loadGraph();
  };

  // Run extraction on all pending
  const handleExtractAll = async () => {
    if (!project || !tenantId) return;

    const profile = project.ctd_profile as unknown as CTDSectionProfile;

    await runProjectPipeline(
      projectId!,
      documents,
      profile,
      project.molecule_name ?? undefined
    );

    await fetchDocuments();
    await loadGraph();
  };

  const canExtract = role === 'redactor' || role === 'admin';

  const qualifiedDocs = documents.filter((d) => d.doc_category_confirmed);
  const pendingDocs = qualifiedDocs.filter(
    (d) => d.status !== 'extracted' && d.status !== 'extracting'
  );
  const extractedDocs = qualifiedDocs.filter((d) => d.status === 'extracted');
  const errorDocs = documents.filter((d) => d.status === 'error');

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-navy-200 border-t-teal-600" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-4">
        <p className="text-navy-500">Project not found.</p>
        <Button variant="secondary" onClick={() => navigate('/projects')}>
          <ArrowLeft className="h-4 w-4" />
          Back to projects
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <Link
          to={`/projects/${projectId}`}
          className="mb-3 inline-flex items-center gap-1 text-sm text-navy-400 hover:text-navy-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to project
        </Link>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="font-display text-3xl text-navy-900">
              Extraction Pipeline
            </h1>
            <p className="mt-1 text-sm text-navy-500">
              {project.name} — Parse, extract, and validate CTD data
            </p>
          </div>

          {canExtract && (
            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  resetStatus();
                  loadGraph();
                }}
              >
                <RefreshCw className="h-4 w-4" />
                Refresh
              </Button>
              <Button
                onClick={handleExtractAll}
                loading={status.stage !== 'idle' && status.stage !== 'complete' && status.stage !== 'error'}
                disabled={pendingDocs.length === 0}
              >
                <Play className="h-4 w-4" />
                Extract All ({pendingDocs.length})
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Pipeline status */}
      {status.stage !== 'idle' && (
        <Card
          className={
            status.stage === 'error'
              ? 'border-red-200 bg-red-50/30'
              : status.stage === 'complete'
              ? 'border-emerald-200 bg-emerald-50/30'
              : ''
          }
        >
          <div className="flex items-center gap-4">
            {status.stage === 'complete' ? (
              <CheckCircle2 className="h-6 w-6 text-emerald-500" />
            ) : status.stage === 'error' ? (
              <AlertTriangle className="h-6 w-6 text-red-500" />
            ) : (
              <Loader2 className="h-6 w-6 animate-spin text-teal-500" />
            )}

            <div className="flex-1">
              <div className="flex items-center gap-2">
                <Badge
                  variant={
                    status.stage === 'error'
                      ? 'danger'
                      : status.stage === 'complete'
                      ? 'success'
                      : 'info'
                  }
                >
                  {status.stage}
                </Badge>
                <span className="text-sm text-navy-700">{status.message}</span>
              </div>

              {status.stage !== 'complete' && status.stage !== 'error' && (
                <div className="mt-2">
                  <ProgressBar value={status.progress} color="teal" />
                </div>
              )}

              {status.errors.length > 0 && (
                <div className="mt-2 space-y-1">
                  {status.errors.slice(0, 3).map((err, i) => (
                    <p key={i} className="text-xs text-red-600">
                      {err}
                    </p>
                  ))}
                  {status.errors.length > 3 && (
                    <p className="text-xs text-red-400">
                      +{status.errors.length - 3} more errors
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Stats row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card padding="sm" hover>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2">
              <FileText className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-navy-400">Qualified</p>
              <p className="font-mono text-xl font-semibold text-navy-800">
                {qualifiedDocs.length}
              </p>
            </div>
          </div>
        </Card>

        <Card padding="sm" hover>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-emerald-50 p-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-xs text-navy-400">Extracted</p>
              <p className="font-mono text-xl font-semibold text-navy-800">
                {extractedDocs.length}
              </p>
            </div>
          </div>
        </Card>

        <Card padding="sm" hover>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-50 p-2">
              <Sparkles className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-xs text-navy-400">Pending</p>
              <p className="font-mono text-xl font-semibold text-navy-800">
                {pendingDocs.length}
              </p>
            </div>
          </div>
        </Card>

        <Card padding="sm" hover>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-red-50 p-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <p className="text-xs text-navy-400">Errors</p>
              <p className="font-mono text-xl font-semibold text-navy-800">
                {errorDocs.length}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Main content */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Document list */}
        <div className="lg:col-span-1">
          <Card padding="none">
            <div className="border-b border-navy-100 px-5 py-4">
              <h3 className="font-display text-lg text-navy-900">Documents</h3>
            </div>
            <div className="divide-y divide-navy-50">
              {qualifiedDocs.length === 0 ? (
                <div className="px-5 py-8 text-center">
                  <FileText className="mx-auto h-8 w-8 text-navy-300" />
                  <p className="mt-2 text-sm text-navy-400">
                    No qualified documents yet.
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-2"
                    onClick={() => navigate(`/projects/${projectId}/documents`)}
                  >
                    Go to documents
                  </Button>
                </div>
              ) : (
                qualifiedDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center gap-3 px-5 py-3 hover:bg-navy-50/50"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-navy-800">
                        {doc.file_name}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2">
                        <DocCategoryBadge
                          category={doc.doc_category}
                          confirmed={doc.doc_category_confirmed}
                        />
                        <DocStatusBadge status={doc.status} />
                      </div>
                    </div>

                    {canExtract &&
                      doc.status !== 'extracted' &&
                      doc.status !== 'extracting' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleExtractDocument(doc.id)}
                          disabled={
                            status.stage !== 'idle' &&
                            status.stage !== 'complete' &&
                            status.stage !== 'error'
                          }
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                        </Button>
                      )}

                    {doc.status === 'extracted' && (
                      <button
                        onClick={() =>
                          navigate(`/projects/${projectId}/extractions/${doc.id}`)
                        }
                        className="text-xs font-medium text-teal-600 hover:text-teal-700"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        {/* Right: Knowledge Graph */}
        <div className="lg:col-span-2">
          {graph ? (
            <KnowledgeGraphView
              graph={graph}
              onNodeClick={(sectionCode, fieldKey) => {
                navigate(
                  `/projects/${projectId}/ctd?section=${sectionCode}&field=${fieldKey}`
                );
              }}
            />
          ) : (
            <Card className="py-16 text-center">
              <Network className="mx-auto h-12 w-12 text-navy-300" />
              <p className="mt-4 text-navy-500">
                No knowledge graph yet. Run extraction to build it.
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
