import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FileText, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import type { Project } from '@/types';

// Interface renommée pour correspondre au composant
interface SectionProgressProps {
  project: Project;
  documentCount: number;
  conflictCount: number;
  completionPct: number;
}

const statusConfig: Record<string, { variant: 'default' | 'success' | 'warning' | 'info'; label: string }> = {
  draft: { variant: 'default', label: 'Draft' },
  in_review: { variant: 'warning', label: 'In Review' },
  approved: { variant: 'success', label: 'Approved' },
  exported: { variant: 'info', label: 'Exported' },
};

const ctdTypeLabels: Record<string, string> = {
  M2: 'Module 2 — Summaries',
  M3: 'Module 3 — CMC',
  M4: 'Module 4 — Preclinical',
  M5: 'Module 5 — Clinical',
};

// Composant renommé pour correspondre au nom du fichier
export function SectionProgress({
  project,
  documentCount,
  conflictCount,
  completionPct,
}: SectionProgressProps) {
  const status = statusConfig[project.status] ?? statusConfig.draft;

  return (
    <Link
      to={`/projects/${project.id}`}
      className="group block rounded-xl border border-navy-100 bg-white p-5 shadow-sm transition-all duration-200 hover:border-teal-300 hover:shadow-md"
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-lg font-semibold text-navy-900 group-hover:text-teal-700 transition-colors">
            {project.name}
          </h3>
          <p className="text-sm text-navy-500 mt-1">
            {project.molecule_name || 'No molecule specified'}
          </p>
        </div>
        <Badge variant={status.variant}>{status.label}</Badge>
      </div>

      {/* Meta */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-navy-500">
        {project.ctd_type && (
          <span className="inline-flex items-center gap-1">
            <span className="font-medium text-navy-700">
              {ctdTypeLabels[project.ctd_type] ?? project.ctd_type}
            </span>
          </span>
        )}
        {project.regulatory_authority && (
          <span className="rounded bg-navy-50 px-1.5 py-0.5 font-mono text-[11px]">
            {project.regulatory_authority}
          </span>
        )}
      </div>

      {/* Stats row */}
      <div className="mt-4 flex items-center gap-5">
        <div className="flex items-center gap-1.5 text-xs text-navy-500">
          <FileText className="h-3.5 w-3.5" />
          <span>{documentCount} doc{documentCount !== 1 ? 's' : ''}</span>
        </div>

        {conflictCount > 0 ? (
          <div className="flex items-center gap-1.5 text-xs text-amber-600">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>{conflictCount} conflict{conflictCount > 1 ? 's' : ''}</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-xs text-emerald-600">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>No conflicts</span>
          </div>
        )}
      </div>

      {/* Completion bar */}
      <div className="mt-4">
        <div className="mb-1 flex items-center justify-between text-xs">
          <span className="text-navy-400">Completion</span>
          <span className="font-mono font-medium text-navy-600">
            {completionPct}%
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-navy-100">
          <div
            className="h-full rounded-full bg-teal-500 transition-all duration-700"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>

      {/* Hover arrow */}
      <div className="mt-4 flex items-center gap-1 text-xs font-medium text-teal-600 opacity-0 transition-opacity group-hover:opacity-100">
        Open project
        <ArrowRight className="h-3.5 w-3.5" />
      </div>
    </Link>
  );
}