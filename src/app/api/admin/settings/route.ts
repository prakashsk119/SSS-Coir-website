import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { z } from 'zod';
import { getAdminSession } from '@/lib/cms/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const localizedSchema = z.record(z.string(), z.string());

const settingsSchema = z.object({
  companyName: z.string().min(2).max(160),
  brandName: z.string().min(2).max(120),
  domain: z.string().url(),
  email: z.string().email(),
  whatsapp: z.string().min(5).max(40),
  phone: z.string().min(5).max(40),
  location: z.string().min(2).max(200),
  heroHeadline: localizedSchema,
  heroSubheadline: localizedSchema,
  heroPrimaryCta: localizedSchema,
  heroSecondaryCta: localizedSchema,
  footerNote: localizedSchema,
});

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const parsed = settingsSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid settings payload', issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const supabase = createSupabaseAdminClient() || (await createSupabaseServerClient());
  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase is not configured.' },
      { status: 503 }
    );
  }

  const d = parsed.data;
  const { error } = await supabase.from('site_settings').upsert({
    id: 'primary',
    company_name: d.companyName,
    brand_name: d.brandName,
    domain: d.domain,
    email: d.email,
    whatsapp: d.whatsapp,
    phone: d.phone,
    location: d.location,
    hero_headline: d.heroHeadline,
    hero_subheadline: d.heroSubheadline,
    hero_primary_cta: d.heroPrimaryCta,
    hero_secondary_cta: d.heroSecondaryCta,
    footer_note: d.footerNote,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidateTag('cms');
  revalidateTag('site-settings');
  return NextResponse.json({ ok: true });
}
