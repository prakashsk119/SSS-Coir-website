import { NextResponse } from 'next/server';
import { distributorSchema } from '@/lib/validation/rfq';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  checkRateLimit,
  getClientIp,
  verifyTurnstile,
} from '@/lib/security/rate-limit';
import { enqueueAndDispatchNotifications } from '@/lib/notifications/outbox';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`dist:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many requests. Please wait a minute and try again.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = distributorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Validation failed. Please review the highlighted fields.',
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (data.website && data.website.length > 0) {
    return NextResponse.json({ ok: false, error: 'Spam detected.' }, { status: 400 });
  }

  const captchaOk = await verifyTurnstile(data.turnstileToken);
  if (!captchaOk) {
    return NextResponse.json({ ok: false, error: 'Verification failed.' }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Database is not configured yet. Please contact us directly at info@ssscoir.com or WhatsApp +91 99766 44440.',
      },
      { status: 503 }
    );
  }

  if (data.idempotencyKey) {
    const { data: existing } = await supabase
      .from('distributor_registrations')
      .select('id, reference_code')
      .eq('idempotency_key', data.idempotencyKey)
      .maybeSingle();
    if (existing) {
      return NextResponse.json({
        ok: true,
        id: existing.id,
        referenceCode: existing.reference_code,
        duplicate: true,
      });
    }
  }

  const { data: refData, error: refError } = await supabase.rpc(
    'next_enquiry_reference',
    { p_prefix: 'DIST' }
  );
  if (refError || !refData) {
    return NextResponse.json(
      { ok: false, error: 'Unable to generate distributor reference.' },
      { status: 500 }
    );
  }
  const referenceCode = String(refData);

  // Deduplicate CRM customer
  let customerId: string | null = null;
  const emailLower = data.email.trim().toLowerCase();
  const { data: existingCustomer } = await supabase
    .from('customers')
    .select('id, total_enquiries, product_interests')
    .eq('email_normalized', emailLower)
    .maybeSingle();

  const mergedProducts = Array.from(
    new Set([
      ...(Array.isArray(existingCustomer?.product_interests)
        ? (existingCustomer!.product_interests as string[])
        : []),
      ...data.productsOfInterest,
    ])
  );

  if (existingCustomer) {
    customerId = existingCustomer.id;
    await supabase
      .from('customers')
      .update({
        company_name: data.companyName,
        contact_name: data.contactName,
        phone: data.phone || null,
        whatsapp: data.phone || null,
        country: data.country,
        destination_port: data.destinationPort || null,
        product_interests: mergedProducts,
        total_enquiries: Number(existingCustomer.total_enquiries || 0) + 1,
        last_enquiry_at: new Date().toISOString(),
      })
      .eq('id', existingCustomer.id);
  } else {
    const { data: newCust } = await supabase
      .from('customers')
      .insert({
        company_name: data.companyName,
        contact_name: data.contactName,
        email: data.email,
        phone: data.phone || null,
        whatsapp: data.phone || null,
        country: data.country,
        destination_port: data.destinationPort || null,
        product_interests: mergedProducts,
        status: 'lead',
        source: 'distributor',
        total_enquiries: 1,
        last_enquiry_at: new Date().toISOString(),
      })
      .select('id')
      .single();
    customerId = newCust?.id ?? null;
  }

  const submittedAt = new Date().toISOString();
  const { data: inserted, error: insertErr } = await supabase
    .from('distributor_registrations')
    .insert({
      reference_code: referenceCode,
      customer_id: customerId,
      company_name: data.companyName,
      contact_name: data.contactName,
      email: data.email,
      phone: data.phone || null,
      country: data.country,
      destination_port: data.destinationPort || null,
      region_territory: data.regionTerritory || null,
      business_type: data.businessType || null,
      annual_volume_estimate: data.annualVolumeEstimate || null,
      products_of_interest: data.productsOfInterest,
      packaging_preference: data.packagingPreference || null,
      specification_notes: data.specificationNotes || null,
      message: data.message || null,
      documents: data.documents || [],
      privacy_consent: true,
      locale: data.locale || 'en',
      status: 'new',
      idempotency_key: data.idempotencyKey || null,
    })
    .select('id')
    .single();

  if (insertErr || !inserted) {
    console.error('[Distributor] Insert failed:', insertErr?.message);
    return NextResponse.json(
      { ok: false, error: 'Unable to save registration right now.' },
      { status: 500 }
    );
  }

  await supabase.from('crm_activities').insert({
    entity_type: 'distributor',
    entity_id: inserted.id,
    customer_id: customerId,
    activity_type: 'created',
    summary: `New distributor registration (${referenceCode}) from ${data.companyName}, ${data.country}`,
  });

  const notifications = await enqueueAndDispatchNotifications({
    entityType: 'distributor',
    entityId: inserted.id,
    referenceCode,
    companyName: data.companyName,
    contactName: data.contactName,
    email: data.email,
    phone: data.phone || undefined,
    country: data.country,
    destinationPort: data.destinationPort || undefined,
    products: data.productsOfInterest,
    quantity: data.annualVolumeEstimate || undefined,
    packaging: data.packagingPreference || undefined,
    specNotes: data.specificationNotes || undefined,
    message: data.message || undefined,
    submittedAt,
  });

  return NextResponse.json({
    ok: true,
    id: inserted.id,
    referenceCode,
    notifications,
  });
}
