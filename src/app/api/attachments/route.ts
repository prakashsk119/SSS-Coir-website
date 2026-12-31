import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';

const ALLOWED_MIME = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const MAX_BYTES = 10 * 1024 * 1024;

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`upload:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many uploads. Please wait a minute.' },
      { status: 429 }
    );
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: 'Private attachment storage is not configured yet.' },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid upload request.' }, { status: 400 });
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: 'No file selected.' }, { status: 400 });
  }
  if (!ALLOWED_MIME.has(file.type)) {
    return NextResponse.json(
      { ok: false, error: 'Allowed formats: PDF, JPG, PNG, WebP, DOCX.' },
      { status: 400 }
    );
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { ok: false, error: 'File must be 10 MB or smaller.' },
      { status: 400 }
    );
  }

  const ext = file.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'bin';
  const safeBase = file.name
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 60);
  const unique = crypto.randomBytes(6).toString('hex');
  const storagePath = `enquiries/${new Date().getFullYear()}/${Date.now()}-${unique}-${safeBase}.${ext}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  const { error } = await supabase.storage
    .from('rfq-attachments')
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    console.error('[Attachment] Upload error:', error.message);
    return NextResponse.json(
      { ok: false, error: 'Attachment upload failed.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    attachment: {
      name: file.name,
      path: storagePath,
      size: file.size,
      type: file.type,
    },
  });
}
