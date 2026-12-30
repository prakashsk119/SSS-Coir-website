import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession } from '@/lib/cms/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const statusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['new', 'reviewing', 'quoted', 'closed']),
  internalNotes: z.string().max(2000).optional(),
});

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const parsed = statusSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient() || (await createSupabaseServerClient());
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
  }

  const update: Record<string, unknown> = { status: parsed.data.status };
  if (parsed.data.internalNotes !== undefined) {
    update.internal_notes = parsed.data.internalNotes;
  }

  const { error } = await supabase
    .from('rfq_inquiries')
    .update(update)
    .eq('id', parsed.data.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
