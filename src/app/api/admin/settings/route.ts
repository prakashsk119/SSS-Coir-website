import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { z } from 'zod';
import { getAdminSession, hasRole, ROLE_GROUPS } from '@/lib/cms/auth';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { writeAuditLog } from '@/lib/security/audit';

const localizedSchema = z.record(z.string(), z.string());

const settingsSchema = z.object({
  companyName: z.string().min(2).max(160),
  brandName: z.string().min(2).max(120),
  domain: z.string().url(),
  email: z.string().email(),
  whatsapp: z.string().min(5).max(40),
  phone: z.string().min(5).max(40),
  location: z.string().min(2).max(200),
  logoUrl: z.string().nullable().optional(),
  whatsappRecipientNumber: z.string().max(40).nullable().optional(),
  heroHeadline: localizedSchema,
  heroSubheadline: localizedSchema,
  heroPrimaryCta: localizedSchema,
  heroSecondaryCta: localizedSchema,
  footerNote: localizedSchema,
  socialLinks: z.record(z.string(), z.string()).optional(),
  seoDefaults: z
    .object({
      title: z.string().optional(),
      description: z.string().optional(),
      ogImage: z.string().optional(),
    })
    .optional(),
  notificationPreferences: z
    .object({
      emailEnabled: z.boolean().optional(),
      whatsappEnabled: z.boolean().optional(),
      soundEnabled: z.boolean().optional(),
      browserPushEnabled: z.boolean().optional(),
    })
    .optional(),
  enabledLanguages: z.array(z.string()).optional(),
});

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.contentOrAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const parsed = settingsSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid settings payload', issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const supabase = createSupabaseAdminClient();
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
    logo_url: d.logoUrl ?? null,
    whatsapp_recipient_number: d.whatsappRecipientNumber ?? d.whatsapp,
    hero_headline: d.heroHeadline,
    hero_subheadline: d.heroSubheadline,
    hero_primary_cta: d.heroPrimaryCta,
    hero_secondary_cta: d.heroSecondaryCta,
    footer_note: d.footerNote,
    social_links: d.socialLinks ?? {},
    seo_defaults: d.seoDefaults ?? {},
    notification_preferences: d.notificationPreferences ?? {
      emailEnabled: true,
      whatsappEnabled: true,
      soundEnabled: false,
      browserPushEnabled: false,
    },
    enabled_languages: d.enabledLanguages ?? ['en', 'es', 'ar', 'fr', 'ko'],
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await writeAuditLog({
    session,
    action: 'update_site_settings',
    resourceType: 'site_settings',
    resourceId: 'primary',
    changes: { companyName: d.companyName, email: d.email },
  });

  revalidateTag('cms');
  revalidateTag('site-settings');
  return NextResponse.json({ ok: true });
}
