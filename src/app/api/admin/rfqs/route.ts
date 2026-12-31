import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession, hasRole, ROLE_GROUPS } from '@/lib/cms/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { writeAuditLog } from '@/lib/security/audit';
import { deliverEmail } from '@/lib/email/send-rfq';

const patchSchema = z.object({
  id: z.string().uuid(),
  status: z
    .enum([
      'new',
      'contacted',
      'under_review',
      'quotation_sent',
      'negotiation',
      'converted',
      'rejected',
      'closed',
    ])
    .optional(),
  internalNotes: z.string().max(4000).optional(),
  assignedTo: z.string().uuid().nullable().optional(),
  followUpDate: z.string().nullable().optional(),
  archived: z.boolean().optional(),
});

const replySchema = z.object({
  id: z.string().uuid(),
  to: z.string().email(),
  subject: z.string().min(2).max(200),
  message: z.string().min(2).max(5000),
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
    .from('rfq_inquiries')
    .update(update)
    .eq('id', d.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const summaryParts: string[] = [];
  if (d.status) summaryParts.push(`Status changed to ${d.status.replace(/_/g, ' ')}`);
  if (d.assignedTo !== undefined) summaryParts.push('Assignee updated');
  if (d.followUpDate !== undefined) summaryParts.push(`Follow-up date set to ${d.followUpDate || 'none'}`);
  if (d.archived !== undefined) summaryParts.push(d.archived ? 'Archived enquiry' : 'Restored enquiry');

  await supabase.from('crm_activities').insert({
    entity_type: 'rfq',
    entity_id: d.id,
    actor_id: session!.userId,
    actor_email: session!.email,
    activity_type: d.status
      ? 'status_change'
      : d.archived !== undefined
      ? 'archived'
      : d.assignedTo !== undefined
      ? 'assignment'
      : d.followUpDate !== undefined
      ? 'follow_up'
      : 'note',
    summary: summaryParts.join(' · ') || 'Updated enquiry details',
  });

  await writeAuditLog({
    session,
    action: 'update_rfq',
    resourceType: 'rfq_inquiries',
    resourceId: d.id,
    changes: update,
  });

  return NextResponse.json({ ok: true });
}

export async function POST(request: Request) {
  // Send a direct email reply to the customer from the admin panel
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.salesOrAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const parsed = replySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid reply payload' }, { status: 400 });
  }

  const html = `
    <div style="font-family:Manrope,Arial,sans-serif;padding:24px;background:#F8F5ED;">
      <div style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #D4B478;border-radius:14px;overflow:hidden;">
        <div style="background:#071A14;padding:18px 24px;color:#F8F5ED;">
          <p style="margin:0;font-size:10px;letter-spacing:0.22em;text-transform:uppercase;color:#D4B478;">SSS &amp; COMPANY · SSS Coir</p>
        </div>
        <div style="padding:24px;color:#1D2E27;font-size:14px;line-height:1.7;white-space:pre-line;">${parsed.data.message
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')}</div>
        <div style="padding:14px 24px;background:#F8F5ED;color:#654229;font-size:12px;">
          Pollachi, Tamil Nadu, India · info@ssscoir.com · +91 99766 44440
        </div>
      </div>
    </div>
  `;

  const res = await deliverEmail({
    to: parsed.data.to,
    subject: parsed.data.subject,
    html,
  });

  const supabase = createSupabaseAdminClient();
  if (supabase) {
    await supabase.from('crm_activities').insert({
      entity_type: 'rfq',
      entity_id: parsed.data.id,
      actor_id: session!.userId,
      actor_email: session!.email,
      activity_type: res.status === 'sent' ? 'email_sent' : 'email_failed',
      summary:
        res.status === 'sent'
          ? `Email reply sent to ${parsed.data.to}: ${parsed.data.subject}`
          : `Email reply ${res.status}: ${res.error || 'Provider not configured'}`,
    });
  }

  return NextResponse.json({
    ok: res.status === 'sent',
    status: res.status,
    error: res.error,
  });
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.superOrAdmin)) {
    return NextResponse.json({ error: 'Only Admin or Super Admin can delete enquiries.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing enquiry id' }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
  }

  const { error } = await supabase.from('rfq_inquiries').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await writeAuditLog({
    session,
    action: 'delete_rfq',
    resourceType: 'rfq_inquiries',
    resourceId: id,
  });

  return NextResponse.json({ ok: true });
}
