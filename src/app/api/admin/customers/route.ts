import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession, hasRole, ROLE_GROUPS } from '@/lib/cms/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { writeAuditLog } from '@/lib/security/audit';

const patchSchema = z.object({
  id: z.string().uuid(),
  status: z
    .enum(['lead', 'active', 'negotiation', 'customer', 'inactive'])
    .optional(),
  notes: z.string().max(4000).optional(),
  assignedTo: z.string().uuid().nullable().optional(),
  followUpDate: z.string().nullable().optional(),
  companyName: z.string().min(2).max(160).optional(),
  contactName: z.string().min(2).max(120).optional(),
  phone: z.string().max(40).nullable().optional(),
});

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.salesOrAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
  }

  const d = parsed.data;
  const update: Record<string, unknown> = {};
  if (d.status !== undefined) update.status = d.status;
  if (d.notes !== undefined) update.notes = d.notes;
  if (d.assignedTo !== undefined) update.assigned_to = d.assignedTo;
  if (d.followUpDate !== undefined) update.follow_up_date = d.followUpDate || null;
  if (d.companyName !== undefined) update.company_name = d.companyName;
  if (d.contactName !== undefined) update.contact_name = d.contactName;
  if (d.phone !== undefined) update.phone = d.phone;

  const { error } = await supabase.from('customers').update(update).eq('id', d.id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await writeAuditLog({
    session,
    action: 'update_customer',
    resourceType: 'customers',
    resourceId: d.id,
    changes: update,
  });

  return NextResponse.json({ ok: true });
}
