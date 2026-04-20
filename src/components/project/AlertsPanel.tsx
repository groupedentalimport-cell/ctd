import React from 'react';
import { AlertTriangle, AlertCircle, ShieldCheck } from 'lucide-react';
import type { Conflict } from '@/types';

interface AlertsPanelProps {
  conflicts: Conflict[];
  onResolve?: (conflict: Conflict) => void;
}

export function AlertsPanel({ conflicts, onResolve }: AlertsPanelProps) {
  const unresolved = conflicts.filter((c) => !c.resolved);
  const blocking = unresolved.filter((c) => c.conflict_type === 'blocking');
  const warnings = unresolved.filter((c) => c.conflict_type === 'warning');

  if (unresolved.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4">
        <ShieldCheck className="h-5 w-5 text-emerald-500" />
        <div>
          <p className="text-sm font-medium text-emerald-800">No active alerts</p>
          <p className="text-xs text-emerald-600">All data sources are consistent.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Summary */}
      <div className="flex items-center gap-4">
        {blocking.length > 0 && (
          <div className="flex items-center gap-1.5 text-sm font-medium text-red-600">
            <AlertCircle className="h-4 w-4" />
            {blocking.length} blocking
          </div>
        )}
        {warnings.length > 0 && (
          <div className="flex items-center gap-1.5 text-sm font-medium text-amber-600">
            <AlertTriangle className="h-4 w-4" />
            {warnings.length} warning{warnings.length > 1 ? 's' : ''}
          </div>
        )}
      </div>

      {/* Conflict list */}
      <div className="space-y-2">
        {unresolved.slice(0, 5).map((conflict) => (
          <div
            key={conflict.id}
            className={`
              flex items-center justify-between rounded-lg border px-4 py-3
              ${
                conflict.conflict_type === 'blocking'
                  ? 'border-red-200 bg-red-50'
                  : 'border-amber-200 bg-amber-50'
              }
            `}
          >
            <div className="flex items-center gap-3">
              {conflict.conflict_type === 'blocking' ? (
                <AlertCircle className="h-4 w-4 flex-shrink-0 text-red-500" />
              ) : (
                <AlertTriangle className="h-4 w-4 flex-shrink-0 text-amber-500" />
              )}
              <div>
                <p className="text-sm font-medium text-navy-800">
                  {conflict.field_key}
                </p>
                <p className="text-xs text-navy-500">
                  {conflict.ctd_section} — {conflict.extraction_ids.length} source{conflict.extraction_ids.length > 1 ? 's' : ''} in conflict
                </p>
              </div>
            </div>

            {onResolve && (
              <button
                onClick={() => onResolve(conflict)}
                className="text-xs font-medium text-teal-600 hover:text-teal-700"
              >
                Resolve
              </button>
            )}
          </div>
        ))}

        {unresolved.length > 5 && (
          <p className="text-xs text-navy-400">
            +{unresolved.length - 5} more conflicts
          </p>
        )}
      </div>
    </div>
  );
}
