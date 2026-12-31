import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession, hasRole, ROLE_GROUPS } from '@/lib/cms/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const specSchema = z.object({ label: z.string(), value: z.string() });

const productSchema = z.object({
  id: z.string().optional(),
  slug: z.string().min(2).max(120).regex(/^[a-z0-9-]+$/),
  categorySlug: z.string().min(2).max(100),
  name: z.object({ en: z.string().min(2) }).passthrough(),
  shortSummary: z.object({ en: z.string().min(2) }).passthrough(),
  description: z.object({ en: z.string().min(2) }).passthrough(),
  imageUrl: z.string().min(1),
  specifications: z.array(specSchema).default([]),
  packagingOptions: z.array(z.string()).default([]),
  applications: z.array(z.string()).default([]),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
});

export async function GET() {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.contentOrAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const supabase = createSupabaseAdminClient() || (await createSupabaseServerClient());
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
  }

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ products: data ?? [] });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.contentOrAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const parsed = productSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid product payload', issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const supabase = createSupabaseAdminClient() || (await createSupabaseServerClient());
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
  }

  const p = parsed.data;
  const { data, error } = await supabase
    .from('products')
    .insert({
      slug: p.slug,
      category_slug: p.categorySlug,
      name: p.name,
      short_summary: p.shortSummary,
      description: p.description,
      image_url: p.imageUrl,
      specifications: p.specifications,
      packaging_options: p.packagingOptions,
      applications: p.applications,
      is_featured: p.isFeatured,
      is_published: p.isPublished,
      sort_order: p.sortOrder,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, product: data });
}
