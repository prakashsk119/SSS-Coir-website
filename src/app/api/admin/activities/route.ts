import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession, hasRole, ROLE_GROUPS } from '@/lib/cms/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

const createSchema = z.object({
  entityType: z.enum(['rfq', 'distributor', 'customer']),
  entityId: z.string().uuid(),
  customerId: z.string().uuid().nullable().optional(),
  activityType: z
    .enum(['note', 'follow_up', 'whatsapp_opened', 'status_change'])
    .default('note'),
  summary: z.string().trim().min(1).max(2000),
});

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.salesOrAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const entityType = searchParams.get('entityType');
  const entityId = searchParams.get('entityId');
  const customerId = searchParams.get('customerId');

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ activities: [] });
  }

  let query = supabase
    .from('crm_activities')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  if (customerId) {
    query = query.eq('customer_id', customerId);
  } else if (entityType && entityId) {
    query = query.eq('entity_type', entityType).eq('entity_id', entityId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ activities: data ?? [] });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.salesOrAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid note payload' }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
  }

  const d = parsed.data;
  const { data, error } = await supabase
    .from('crm_activities')
    .insert({
      entity_type: d.entityType,
      entity_id: d.entityId,
      customer_id: d.customerId ?? null,
      actor_id: session!.userId,
      actor_email: session!.email,
      activity_type: d.activityType,
      summary: d.summary,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, activity: data });
}
