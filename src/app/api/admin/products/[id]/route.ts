import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession, hasRole, ROLE_GROUPS } from '@/lib/cms/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const patchSchema = z.object({
  slug: z.string().min(2).max(120).regex(/^[a-z0-9-]+$/).optional(),
  categorySlug: z.string().min(2).max(100).optional(),
  name: z.object({ en: z.string().min(2) }).passthrough().optional(),
  shortSummary: z.object({ en: z.string().min(2) }).passthrough().optional(),
  description: z.object({ en: z.string().min(2) }).passthrough().optional(),
  imageUrl: z.string().min(1).optional(),
  specifications: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
  packagingOptions: z.array(z.string()).optional(),
  applications: z.array(z.string()).optional(),
  isFeatured: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.contentOrAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const { id } = await context.params;
  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient() || (await createSupabaseServerClient());
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
  }

  const p = parsed.data;
  const update: Record<string, unknown> = {};
  if (p.slug !== undefined) update.slug = p.slug;
  if (p.categorySlug !== undefined) update.category_slug = p.categorySlug;
  if (p.name !== undefined) update.name = p.name;
  if (p.shortSummary !== undefined) update.short_summary = p.shortSummary;
  if (p.description !== undefined) update.description = p.description;
  if (p.imageUrl !== undefined) update.image_url = p.imageUrl;
  if (p.specifications !== undefined) update.specifications = p.specifications;
  if (p.packagingOptions !== undefined) update.packaging_options = p.packagingOptions;
  if (p.applications !== undefined) update.applications = p.applications;
  if (p.isFeatured !== undefined) update.is_featured = p.isFeatured;
  if (p.isPublished !== undefined) update.is_published = p.isPublished;
  if (p.sortOrder !== undefined) update.sort_order = p.sortOrder;

  const { error } = await supabase.from('products').update(update).eq('id', id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.contentOrAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const { id } = await context.params;
  const supabase = createSupabaseAdminClient() || (await createSupabaseServerClient());
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
  }

  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
