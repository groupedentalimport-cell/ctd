import React from 'react';
import { Badge } from '@/components/ui/Badge';
import type { DocumentStatus } from '@/types';

interface DocStatusBadgeProps {
  status: DocumentStatus;
}

const statusConfig: Record<string, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'info' }> = {
  uploaded: { label: 'Uploaded', variant: 'default' },
  parsing: { label: 'Parsing', variant: 'info' },
  parsed: { label: 'Parsed', variant: 'info' },
  extracting: { label: 'Extracting', variant: 'warning' },
  extracted: { label: 'Extracted', variant: 'success' },
  error: { label: 'Error', variant: 'danger' },
};

export function DocStatusBadge({ status }: DocStatusBadgeProps) {
  const config = statusConfig[status] ?? statusConfig.uploaded;
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
