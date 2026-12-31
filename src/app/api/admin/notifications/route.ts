import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession, hasRole, ROLE_GROUPS } from '@/lib/cms/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

const patchSchema = z.object({
  id: z.string().uuid().optional(),
  markAll: z.boolean().optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.anyAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ notifications: [], unreadCount: 0 });
  }

  const { data } = await supabase
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);

  const items = data ?? [];
  const unreadCount = items.filter((n) => !n.is_read).length;

  return NextResponse.json({ notifications: items, unreadCount });
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.anyAdmin)) {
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

  const now = new Date().toISOString();
  if (parsed.data.markAll) {
    await supabase
      .from('notifications')
      .update({ is_read: true, read_by: session!.userId, read_at: now })
      .eq('is_read', false);
  } else if (parsed.data.id) {
    await supabase
      .from('notifications')
      .update({ is_read: true, read_by: session!.userId, read_at: now })
      .eq('id', parsed.data.id);
  }

  return NextResponse.json({ ok: true });
}
