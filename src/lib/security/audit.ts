import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import type { AdminSession } from '@/lib/cms/auth';

export async function writeAuditLog(params: {
  session: AdminSession | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  changes?: Record<string, unknown>;
  ipAddress?: string;
}) {
  const supabase = createSupabaseAdminClient();
  if (!supabase) return;

  try {
    await supabase.from('audit_logs').insert({
      actor_id: params.session?.userId ?? null,
      actor_email: params.session?.email ?? null,
      actor_role: params.session?.role ?? null,
      action: params.action,
      resource_type: params.resourceType,
      resource_id: params.resourceId ?? null,
      changes: params.changes ?? {},
      ip_address: params.ipAddress ?? null,
    });
  } catch (err) {
    console.error('[Audit] Failed writing audit log:', err);
  }
}
