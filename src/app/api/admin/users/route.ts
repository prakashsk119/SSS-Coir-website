import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession, hasRole, ROLE_GROUPS } from '@/lib/cms/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { writeAuditLog } from '@/lib/security/audit';

const roleSchema = z.object({
  id: z.string().uuid(),
  role: z.enum(['super_admin', 'admin', 'sales_executive', 'content_editor']),
  isActive: z.boolean().optional(),
  fullName: z.string().max(120).optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.superOrAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) return NextResponse.json({ users: [] });

  const { data, error } = await supabase
    .from('admin_profiles')
    .select('id, email, full_name, role, is_active, phone, last_login_at, created_at')
    .order('created_at', { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ users: data ?? [] });
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.superOnly)) {
    return NextResponse.json(
      { error: 'Only Super Admin can change user roles.' },
      { status: 403 }
    );
  }

  const parsed = roleSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
  }

  const update: Record<string, unknown> = { role: parsed.data.role };
  if (parsed.data.isActive !== undefined) update.is_active = parsed.data.isActive;
  if (parsed.data.fullName !== undefined) update.full_name = parsed.data.fullName;

  const { error } = await supabase
    .from('admin_profiles')
    .update(update)
    .eq('id', parsed.data.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await writeAuditLog({
    session,
    action: 'update_admin_role',
    resourceType: 'admin_profiles',
    resourceId: parsed.data.id,
    changes: update,
  });

  return NextResponse.json({ ok: true });
}
