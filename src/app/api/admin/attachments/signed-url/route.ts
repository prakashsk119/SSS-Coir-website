import { NextResponse } from 'next/server';
import { getAdminSession, hasRole, ROLE_GROUPS } from '@/lib/cms/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.salesOrAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = (await request.json()) as { path?: string };
  if (!body.path || body.path.includes('..')) {
    return NextResponse.json({ error: 'Invalid path' }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
  }

  const { data, error } = await supabase.storage
    .from('rfq-attachments')
    .createSignedUrl(body.path, 300);

  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: 'Unable to sign URL' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, signedUrl: data.signedUrl });
}
