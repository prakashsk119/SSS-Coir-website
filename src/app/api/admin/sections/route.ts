import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession, hasRole, ROLE_GROUPS } from '@/lib/cms/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const sectionSchema = z.object({
  pageSlug: z.string().min(1).max(60),
  sectionKey: z.string().min(1).max(60),
  eyebrow: z.record(z.string(), z.string()),
  heading: z.record(z.string(), z.string()),
  body: z.record(z.string(), z.string()),
});

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.contentOrAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const parsed = sectionSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid section payload' }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient() || (await createSupabaseServerClient());
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
  }

  const s = parsed.data;
  const { error } = await supabase.from('page_sections').upsert(
    {
      page_slug: s.pageSlug,
      section_key: s.sectionKey,
      eyebrow: s.eyebrow,
      heading: s.heading,
      body: s.body,
      is_published: true,
    },
    { onConflict: 'page_slug,section_key' }
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
