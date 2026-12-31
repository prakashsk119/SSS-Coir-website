import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession, hasRole, ROLE_GROUPS } from '@/lib/cms/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { writeAuditLog } from '@/lib/security/audit';

const docSchema = z.object({
  collection: z.enum(['quality', 'catalogue']),
  title: z.string().min(2).max(200),
  description: z.string().max(1000).optional(),
  documentType: z.string().max(80).optional(),
  language: z.string().max(16).optional(),
  versionLabel: z.string().max(40).optional(),
  publicUrl: z.string().url(),
  status: z.enum(['draft', 'published']).default('draft'),
});

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.contentOrAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const parsed = docSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid document payload' }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const d = parsed.data;
  const table = d.collection === 'quality' ? 'quality_documents' : 'catalogue_documents';
  const row: Record<string, unknown> =
    d.collection === 'quality'
      ? {
          title: { en: d.title },
          description: { en: d.description || '' },
          document_type: d.documentType || 'quality_sheet',
          public_url: d.publicUrl,
          status: d.status,
        }
      : {
          title: { en: d.title },
          language: d.language || 'en',
          version_label: d.versionLabel || null,
          public_url: d.publicUrl,
          status: d.status,
        };

  const { data, error } = await supabase.from(table).insert(row).select('*').single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await writeAuditLog({
    session,
    action: `create_${d.collection}_document`,
    resourceType: table,
    resourceId: data.id,
    changes: { title: d.title, status: d.status },
  });

  return NextResponse.json({ ok: true, document: data });
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.contentOrAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const collection = searchParams.get('collection');
  if (!id || (collection !== 'quality' && collection !== 'catalogue')) {
    return NextResponse.json({ error: 'Invalid query' }, { status: 400 });
  }
  const supabase = createSupabaseAdminClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const table = collection === 'quality' ? 'quality_documents' : 'catalogue_documents';
  const { error } = await supabase.from(table).delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
