import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession, hasRole, ROLE_GROUPS } from '@/lib/cms/auth';
import { deliverEmail, getEmailProviderStatus } from '@/lib/email/send-rfq';
import {
  getWhatsAppStatus,
  sendWhatsAppCloudMessage,
} from '@/lib/whatsapp/cloud-api';
import {
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from '@/lib/supabase/env';
import { writeAuditLog } from '@/lib/security/audit';

const testSchema = z.object({
  channel: z.enum(['email', 'whatsapp']),
  recipient: z.string().optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.anyAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  return NextResponse.json({
    supabase: {
      configured: isSupabaseConfigured(),
      serviceRoleSet: isSupabaseServiceRoleConfigured(),
    },
    email: getEmailProviderStatus(),
    whatsapp: getWhatsAppStatus(),
    turnstile: {
      configured: Boolean(
        process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY &&
          process.env.TURNSTILE_SECRET_KEY
      ),
    },
  });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!hasRole(session, ROLE_GROUPS.superOrAdmin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const parsed = testSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid test request' }, { status: 400 });
  }

  if (parsed.data.channel === 'email') {
    const emailCfg = getEmailProviderStatus();
    const target = parsed.data.recipient?.trim() || emailCfg.recipient;
    const res = await deliverEmail({
      to: target,
      subject: 'SSS Coir Admin — Test Email Integration',
      html: `<div style="font-family:Manrope,Arial,sans-serif;padding:24px;background:#F8F5ED;"><div style="max-width:520px;margin:0 auto;background:#071A14;color:#F8F5ED;padding:28px;border-radius:16px;border:1px solid #D4B478;"><p style="margin:0;color:#D4B478;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;">Integration Test</p><h2 style="font-family:Georgia,serif;margin:10px 0 8px;">Email Delivery Verified</h2><p style="font-size:13px;color:#A6B5AB;margin:0;">Triggered by ${session!.email} on ${new Date().toUTCString()}.</p></div></div>`,
    });

    await writeAuditLog({
      session,
      action: 'test_email',
      resourceType: 'integrations',
      changes: { to: target, status: res.status, provider: res.provider },
    });

    return NextResponse.json(res, { status: res.status === 'sent' ? 200 : 422 });
  }

  const waCfg = getWhatsAppStatus();
  const target = parsed.data.recipient?.trim() || waCfg.recipient;
  const res = await sendWhatsAppCloudMessage({
    to: target,
    textBody: `SSS Coir Admin test notification triggered by ${session!.email} at ${new Date().toUTCString()}.`,
    templateParams: ['TEST-0001', 'SSS & COMPANY', session!.email, 'India', 'Integration Test'],
  });

  await writeAuditLog({
    session,
    action: 'test_whatsapp',
    resourceType: 'integrations',
    changes: { to: target, status: res.status, provider: res.provider },
  });

  return NextResponse.json(res, { status: res.status === 'sent' ? 200 : 422 });
}
