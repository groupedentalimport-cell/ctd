import React from 'react';
import { Badge } from '@/components/ui/Badge';
import type { DocCategory } from '@/types';

interface DocCategoryBadgeProps {
  category: DocCategory | null;
  confirmed: boolean;
}

const categoryConfig: Record<string, { label: string; variant: 'default' | 'info' | 'success' | 'warning' | 'neutral' }> = {
  dmf: { label: 'DMF', variant: 'info' },
  stability: { label: 'Stability', variant: 'success' },
  coa: { label: 'CoA', variant: 'info' },
  protocol: { label: 'Protocol', variant: 'default' },
  preclinical: { label: 'Preclinical', variant: 'warning' },
  csr: { label: 'CSR', variant: 'success' },
  other: { label: 'Other', variant: 'neutral' },
};

export function DocCategoryBadge({ category, confirmed }: DocCategoryBadgeProps) {
  if (!category) {
    return <Badge variant="neutral">Unclassified</Badge>;
  }

  const config = categoryConfig[category] ?? categoryConfig.other;

  return (
    <div className="flex items-center gap-1.5">
      <Badge variant={config.variant}>{config.label}</Badge>
      {!confirmed && (
        <span className="text-[10px] text-amber-500 font-medium">
          unconfirmed
        </span>
      )}
    </div>
  );
}
