// =============================================================================
// Audit Log Hook — shared across modules
// =============================================================================

import { useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { AuditAction, EntityType } from '@/types';

interface AuditParams {
  action: AuditAction;
  entityType: EntityType;
  entityId?: string;
  projectId?: string;
  tenantId?: string;
  oldValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
}

export function useAuditLog() {
  const { user, tenantId: authTenantId } = useAuth();

  const log = useCallback(
    async (params: AuditParams) => {
      try {
        await supabase.from('audit_log').insert({
          tenant_id: params.tenantId ?? authTenantId,
          project_id: params.projectId ?? null,
          user_id: user?.id ?? null,
          action: params.action,
          entity_type: params.entityType,
          entity_id: params.entityId ?? null,
          old_value: params.oldValue ?? null,
          new_value: params.newValue ?? null,
        });
      } catch (err) {
        console.error('Audit log failed:', err);
      }
    },
    [user, authTenantId]
  );

  return { log };
}
