import { NextResponse } from 'next/server';
import { getAdminSession, hasRole, ROLE_GROUPS } from '@/lib/cms/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { writeAuditLog } from '@/lib/security/audit';

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/svg+xml',
  'video/mp4',
  'application/pdf',
]);

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.contentOrAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      { error: 'SUPABASE_SERVICE_ROLE_KEY is required for media uploads.' },
      { status: 503 }
    );
  }

  const formData = await request.formData();
  const file = formData.get('file');
  const folder = String(formData.get('folder') || 'cms').replace(/[^a-z0-9-_]/gi, '').slice(0, 40) || 'cms';
  const altText = String(formData.get('altText') || '').slice(0, 240);

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json({ error: 'Unsupported file type' }, { status: 400 });
  }
  if (file.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: 'File exceeds 10 MB limit' }, { status: 400 });
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-').toLowerCase();
  const path = `${folder}/${Date.now()}-${safeName}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await supabase.storage.from('media').upload(path, buffer, {
    contentType: file.type,
    upsert: false,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data: pub } = supabase.storage.from('media').getPublicUrl(path);
  const mediaKind = file.type.startsWith('video/')
    ? 'video'
    : file.type === 'application/pdf'
    ? 'document'
    : 'image';

  await supabase.from('media_library').insert({
    file_name: file.name,
    storage_path: path,
    public_url: pub.publicUrl,
    mime_type: file.type,
    size_bytes: file.size,
    folder,
    alt_text: altText || null,
    media_kind: mediaKind,
    uploaded_by: session!.userId,
  });

  await writeAuditLog({
    session,
    action: 'upload_media',
    resourceType: 'media_library',
    changes: { fileName: file.name, path, mediaKind },
  });

  return NextResponse.json({ ok: true, url: pub.publicUrl, path, mediaKind });
}
