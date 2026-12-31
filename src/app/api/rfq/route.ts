import { NextResponse } from 'next/server';
import { rfqSchema } from '@/lib/validation/rfq';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  checkRateLimit,
  getClientIp,
  hashIp,
  verifyTurnstile,
} from '@/lib/security/rate-limit';
import { enqueueAndDispatchNotifications } from '@/lib/notifications/outbox';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`rfq:${ip}`, 10, 60_000);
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

  const parsed = rfqSchema.safeParse(body);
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

  // Honeypot triggered
  if (data.website && data.website.length > 0) {
    return NextResponse.json({ ok: false, error: 'Spam detected.' }, { status: 400 });
  }

  const captchaOk = await verifyTurnstile(data.turnstileToken);
  if (!captchaOk) {
    return NextResponse.json(
      { ok: false, error: 'Verification failed. Please complete the security check.' },
      { status: 400 }
    );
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

  // Prevent duplicate submissions using idempotency key
  if (data.idempotencyKey) {
    const { data: existing } = await supabase
      .from('rfq_inquiries')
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

  // Atomic server-generated reference (e.g. SSS/RFQ/2026/0001)
  const { data: refData, error: refError } = await supabase.rpc(
    'next_enquiry_reference',
    { p_prefix: 'RFQ' }
  );
  if (refError || !refData) {
    console.error('[RFQ] Reference RPC error:', refError?.message);
    return NextResponse.json(
      {
        ok: false,
        error: 'Unable to generate enquiry reference. Please confirm SQL migration 002 is applied.',
      },
      { status: 500 }
    );
  }
  const referenceCode = String(refData);

  // Deduplicate / upsert CRM Customer by normalized business email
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
        source: 'rfq',
        total_enquiries: 1,
        last_enquiry_at: new Date().toISOString(),
      })
      .select('id')
      .single();
    customerId = newCust?.id ?? null;
  }

  // Persist RFQ BEFORE sending external notifications
  const submittedAt = new Date().toISOString();
  const { data: inserted, error: insertErr } = await supabase
    .from('rfq_inquiries')
    .insert({
      reference_code: referenceCode,
      customer_id: customerId,
      company_name: data.companyName,
      contact_name: data.contactName,
      email: data.email,
      phone: data.phone || null,
      country: data.country,
      destination_port: data.destinationPort || null,
      products_of_interest: data.productsOfInterest,
      quantity: data.quantity || null,
      unit: data.unit || null,
      incoterms: data.incoterms || null,
      packaging_preference: data.packagingPreference || null,
      specification_notes: data.specificationNotes || null,
      sample_requested: data.sampleRequested,
      message: data.message || null,
      attachments: data.attachments || [],
      privacy_consent: true,
      locale: data.locale || 'en',
      source_page: data.sourcePage || '/contact',
      status: 'new',
      idempotency_key: data.idempotencyKey || null,
      ip_hash: hashIp(ip),
    })
    .select('id')
    .single();

  if (insertErr || !inserted) {
    console.error('[RFQ] Insert failed:', insertErr?.message);
    return NextResponse.json(
      { ok: false, error: 'Unable to save your enquiry right now. Please try again.' },
      { status: 500 }
    );
  }

  // Insert normalized rfq_selected_products rows
  if (data.productsOfInterest.length > 0) {
    const productRows = data.productsOfInterest.map((name) => ({
      rfq_id: inserted.id,
      product_name: name,
      specification_notes: data.specificationNotes || null,
    }));
    await supabase.from('rfq_selected_products').insert(productRows);
  }

  // Log CRM activity
  await supabase.from('crm_activities').insert({
    entity_type: 'rfq',
    entity_id: inserted.id,
    customer_id: customerId,
    activity_type: 'created',
    summary: `New RFQ submitted (${referenceCode}) from ${data.companyName}, ${data.country}`,
    metadata: { products: data.productsOfInterest },
  });

  // Fire reliable notification outbox (failures never lose the saved enquiry)
  const notifications = await enqueueAndDispatchNotifications({
    entityType: 'rfq',
    entityId: inserted.id,
    referenceCode,
    companyName: data.companyName,
    contactName: data.contactName,
    email: data.email,
    phone: data.phone || undefined,
    country: data.country,
    destinationPort: data.destinationPort || undefined,
    products: data.productsOfInterest,
    quantity: data.quantity || undefined,
    unit: data.unit || undefined,
    incoterms: data.incoterms || undefined,
    packaging: data.packagingPreference || undefined,
    specNotes: data.specificationNotes || undefined,
    sampleRequested: data.sampleRequested,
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
