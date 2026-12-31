import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession, hasRole, ROLE_GROUPS } from '@/lib/cms/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { writeAuditLog } from '@/lib/security/audit';

const patchSchema = z.object({
  id: z.string().uuid(),
  status: z
    .enum(['new', 'under_review', 'approved', 'rejected', 'more_info_requested'])
    .optional(),
  internalNotes: z.string().max(4000).optional(),
  assignedTo: z.string().uuid().nullable().optional(),
  followUpDate: z.string().nullable().optional(),
  archived: z.boolean().optional(),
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
  if (d.internalNotes !== undefined) update.internal_notes = d.internalNotes;
  if (d.assignedTo !== undefined) update.assigned_to = d.assignedTo;
  if (d.followUpDate !== undefined) update.follow_up_date = d.followUpDate || null;
  if (d.archived !== undefined) update.archived = d.archived;

  const { error } = await supabase
    .from('distributor_registrations')
    .update(update)
    .eq('id', d.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await supabase.from('crm_activities').insert({
    entity_type: 'distributor',
    entity_id: d.id,
    actor_id: session!.userId,
    actor_email: session!.email,
    activity_type: d.status ? 'status_change' : 'note',
    summary: d.status
      ? `Distributor status updated to ${d.status.replace(/_/g, ' ')}`
      : 'Updated distributor registration details',
  });

  await writeAuditLog({
    session,
    action: 'update_distributor',
    resourceType: 'distributor_registrations',
    resourceId: d.id,
    changes: update,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.superOrAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const supabase = createSupabaseAdminClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const { error } = await supabase
    .from('distributor_registrations')
    .delete()
    .eq('id', id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await writeAuditLog({
    session,
    action: 'delete_distributor',
    resourceType: 'distributor_registrations',
    resourceId: id,
  });

  return NextResponse.json({ ok: true });
}
