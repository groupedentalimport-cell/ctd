import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  FileText,
  FolderPlus,
  Upload,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Settings,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useDocuments } from '@/hooks/useDocuments';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { SectionProgress } from '@/components/project/SectionProgress';
import { AlertsPanel } from '@/components/project/AlertsPanel';
import { flattenSections } from '@/lib/ctd-profiles';
import type { Project, Conflict, CTDSectionProfile, CTDSection } from '@/types';

export function ProjectDashboardPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { role } = useAuth();

  const [project, setProject] = useState<Project | null>(null);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [loading, setLoading] = useState(true);
  const [sectionCounts, setSectionCounts] = useState<
    Record<string, { filled: number; total: number; hasConflict: boolean }>
  >({});

  const { documents } = useDocuments(projectId);

  const loadProject = useCallback(async () => {
    if (!projectId) return;

    setLoading(true);

    // Fetch project
    const { data: proj } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single();

    if (proj) {
      setProject(proj as unknown as Project);
    }

    // Fetch unresolved conflicts
    const { data: conflictData } = await supabase
      .from('conflicts')
      .select('*')
      .eq('project_id', projectId)
      .eq('resolved', false);

    if (conflictData) {
      setConflicts(conflictData as Conflict[]);
    }

    // Fetch CTD form entries for progress
    const { data: entries } = await supabase
      .from('ctd_form_entries')
      .select('ctd_section, field_key, entry_status')
      .eq('project_id', projectId);

    // Calculate section progress
    const profile = proj?.ctd_profile as unknown as CTDSectionProfile | null;
    if (profile) {
      const flat = flattenSections(profile.sections);
      const counts: Record<string, { filled: number; total: number; hasConflict: boolean }> = {};

      for (const section of flat) {
        let filled = 0;
        const total = section.fields.length;
        let hasConflict = false;

        for (const field of section.fields) {
          const entry = entries?.find(
            (e) => e.ctd_section === section.code && e.field_key === field.key
          );
          if (
            entry &&
            (entry.entry_status === 'accepted' || entry.entry_status === 'modified')
          ) {
            filled++;
          }
        }

        // Check if this section has conflicts
        if (conflictData?.some((c) => c.ctd_section === section.code)) {
          hasConflict = true;
        }

        counts[section.code] = { filled, total, hasConflict };
      }

      setSectionCounts(counts);
    }

    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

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

  const profile = project.ctd_profile as unknown as CTDSectionProfile | null;
  const sections = profile?.sections ?? [];

  // Calculate global completion
  const totalFields = Object.values(sectionCounts).reduce(
    (sum, s) => sum + s.total,
    0
  );
  const filledFields = Object.values(sectionCounts).reduce(
    (sum, s) => sum + s.filled,
    0
  );
  const globalPct =
    totalFields > 0 ? Math.round((filledFields / totalFields) * 100) : 0;

  // Document stats
  const docCount = documents.length;
  const extractedDocs = documents.filter((d) => d.status === 'extracted').length;
  const errorDocs = documents.filter((d) => d.status === 'error').length;

  const canUpload = role === 'redactor' || role === 'admin';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Back + Header */}
      <div>
        <Link
          to="/projects"
          className="mb-3 inline-flex items-center gap-1 text-sm text-navy-400 hover:text-navy-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All projects
        </Link>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="font-display text-3xl text-navy-900">{project.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-navy-500">
              {project.molecule_name && (
                <span>
                  <strong className="text-navy-700">Molecule:</strong>{' '}
                  {project.molecule_name}
                </span>
              )}
              {project.ctd_type && (
                <Badge variant="info">{project.ctd_type}</Badge>
              )}
              {project.regulatory_authority && (
                <Badge variant="default">{project.regulatory_authority}</Badge>
              )}
              <Badge
                variant={
                  project.status === 'approved'
                    ? 'success'
                    : project.status === 'in_review'
                    ? 'warning'
                    : 'default'
                }
              >
                {project.status}
              </Badge>
            </div>
          </div>

          {canUpload && (
            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() => navigate(`/projects/${projectId}/documents`)}
              >
                <FileText className="h-4 w-4" />
                Documents
              </Button>
              <Button onClick={() => navigate(`/projects/${projectId}/upload`)}>
                <Upload className="h-4 w-4" />
                Upload
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card padding="sm" hover>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-teal-50 p-2">
              <CheckCircle2 className="h-5 w-5 text-teal-600" />
            </div>
            <div>
              <p className="text-xs text-navy-400">Completion</p>
              <p className="font-mono text-xl font-semibold text-navy-800">
                {globalPct}%
              </p>
            </div>
          </div>
        </Card>

        <Card padding="sm" hover>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2">
              <FileText className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-navy-400">Documents</p>
              <p className="font-mono text-xl font-semibold text-navy-800">
                {docCount}
                <span className="ml-1 text-sm text-navy-400">
                  ({extractedDocs} extracted)
                </span>
              </p>
            </div>
          </div>
        </Card>

        <Card padding="sm" hover>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-50 p-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-xs text-navy-400">Conflicts</p>
              <p className="font-mono text-xl font-semibold text-navy-800">
                {conflicts.length}
              </p>
            </div>
          </div>
        </Card>

        <Card padding="sm" hover>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-navy-50 p-2">
              <Clock className="h-5 w-5 text-navy-500" />
            </div>
            <div>
              <p className="text-xs text-navy-400">Updated</p>
              <p className="text-sm font-medium text-navy-700">
                {new Date(project.updated_at).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Main content: two-column layout */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Left: Sections progress (3 cols) */}
        <div className="lg:col-span-3">
          <Card padding="none">
            <div className="border-b border-navy-100 px-5 py-4">
              <h3 className="font-display text-lg text-navy-900">
                CTD Sections
              </h3>
              <p className="text-sm text-navy-500">
                {filledFields} of {totalFields} fields completed
              </p>
            </div>
            <div className="p-3">
              <SectionProgress
                sections={sections}
                filledCounts={sectionCounts}
                onSectionClick={(code) =>
                  navigate(`/projects/${projectId}/ctd?section=${code}`)
                }
              />
            </div>
          </Card>
        </div>

        {/* Right: Alerts + Documents (2 cols) */}
        <div className="space-y-6 lg:col-span-2">
          {/* Alerts */}
          <Card>
            <CardHeader
              title="Active Alerts"
              subtitle={
                conflicts.length > 0
                  ? `${conflicts.filter((c) => !c.resolved).length} unresolved`
                  : undefined
              }
            />
            <AlertsPanel conflicts={conflicts} />
          </Card>

          {/* Recent documents */}
          <Card>
            <CardHeader
              title="Recent Documents"
              action={
                docCount > 0 ? (
                  <Link
                    to={`/projects/${projectId}/documents`}
                    className="text-xs font-medium text-teal-600 hover:text-teal-700"
                  >
                    View all
                  </Link>
                ) : undefined
              }
            />
            {documents.length === 0 ? (
              <div className="py-6 text-center">
                <FileText className="mx-auto h-8 w-8 text-navy-300" />
                <p className="mt-2 text-sm text-navy-400">
                  No documents uploaded yet.
                </p>
                {canUpload && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-2"
                    onClick={() => navigate(`/projects/${projectId}/upload`)}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload first document
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {documents.slice(0, 5).map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-navy-50"
                  >
                    <FileText className="h-4 w-4 flex-shrink-0 text-navy-400" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-navy-700">
                        {doc.file_name}
                      </p>
                      <p className="text-xs text-navy-400">
                        {new Date(doc.uploaded_at).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge
                      variant={
                        doc.status === 'extracted'
                          ? 'success'
                          : doc.status === 'error'
                          ? 'danger'
                          : 'default'
                      }
                    >
                      {doc.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
