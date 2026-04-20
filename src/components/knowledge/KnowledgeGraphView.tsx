import React, { useMemo } from 'react';
import {
  Network,
  AlertCircle,
  CheckCircle2,
  BarChart3,
  Layers,
} from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ConfidenceMeter } from '@/components/extraction/ConfidenceMeter';
import type { KnowledgeGraph, KnowledgeNode } from '@/lib/knowledge';

interface KnowledgeGraphViewProps {
  graph: KnowledgeGraph;
  onNodeClick?: (sectionCode: string, fieldKey: string) => void;
}

export function KnowledgeGraphView({ graph, onNodeClick }: KnowledgeGraphViewProps) {
  const nodesBySection = useMemo(() => {
    const grouped = new Map<string, KnowledgeNode[]>();
    for (const [, node] of graph.nodes) {
      const existing = grouped.get(node.sectionCode);
      if (existing) {
        existing.push(node);
      } else {
        grouped.set(node.sectionCode, [node]);
      }
    }
    return grouped;
  }, [graph]);

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card padding="sm" hover>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-teal-50 p-2">
              <Layers className="h-5 w-5 text-teal-600" />
            </div>
            <div>
              <p className="text-xs text-navy-400">Fields with data</p>
              <p className="font-mono text-xl font-semibold text-navy-800">
                {graph.stats.fieldsWithValues}
              </p>
            </div>
          </div>
        </Card>

        <Card padding="sm" hover>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2">
              <BarChart3 className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-navy-400">Total extractions</p>
              <p className="font-mono text-xl font-semibold text-navy-800">
                {graph.stats.totalExtractions}
              </p>
            </div>
          </div>
        </Card>

        <Card padding="sm" hover>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-50 p-2">
              <AlertCircle className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-xs text-navy-400">Conflicts</p>
              <p className="font-mono text-xl font-semibold text-navy-800">
                {graph.stats.fieldsWithConflicts}
              </p>
            </div>
          </div>
        </Card>

        <Card padding="sm" hover>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-emerald-50 p-2">
              <Network className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-xs text-navy-400">Sections covered</p>
              <p className="font-mono text-xl font-semibold text-navy-800">
                {graph.stats.sectionsCovered.length}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Nodes by section */}
      <Card padding="none">
        <div className="border-b border-navy-100 px-5 py-4">
          <h3 className="font-display text-lg text-navy-900">
            Knowledge Graph — Field Map
          </h3>
          <p className="text-sm text-navy-500">
            All extracted data organized by CTD section
          </p>
        </div>

        <div className="divide-y divide-navy-50">
          {Array.from(nodesBySection.entries())
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([section, nodes]) => (
              <div key={section} className="px-5 py-4">
                <div className="mb-3 flex items-center gap-2">
                  <code className="rounded bg-navy-50 px-2 py-0.5 text-xs font-semibold text-navy-600">
                    {section}
                  </code>
                  <span className="text-sm text-navy-400">
                    {nodes.length} field{nodes.length > 1 ? 's' : ''}
                  </span>
                </div>

                <div className="space-y-2">
                  {nodes.map((node) => (
                    <button
                      key={`${node.sectionCode}.${node.fieldKey}`}
                      onClick={() =>
                        onNodeClick?.(node.sectionCode, node.fieldKey)
                      }
                      className={`
                        flex w-full items-center gap-4 rounded-lg px-4 py-3
                        text-left transition-all hover:bg-navy-50
                        ${
                          node.conflictStatus === 'blocking'
                            ? 'border border-red-200 bg-red-50/30'
                            : node.conflictStatus === 'warning'
                            ? 'border border-amber-200 bg-amber-50/30'
                            : ''
                        }
                      `}
                    >
                      {/* Field name */}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-navy-800">
                          {node.fieldKey}
                        </p>
                        {node.bestValue && (
                          <p className="mt-0.5 truncate text-xs text-navy-500">
                            {node.bestValue}
                          </p>
                        )}
                      </div>

                      {/* Metrics */}
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-navy-400">
                          {node.values.length} source{node.values.length > 1 ? 's' : ''}
                        </span>

                        <ConfidenceMeter
                          value={node.bestConfidence}
                          size="sm"
                        />

                        {node.conflictStatus === 'none' ||
                        node.conflictStatus === 'identical' ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <AlertCircle
                            className={`h-4 w-4 ${
                              node.conflictStatus === 'blocking'
                                ? 'text-red-500'
                                : 'text-amber-500'
                            }`}
                          />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
        </div>
      </Card>
    </div>
  );
}
