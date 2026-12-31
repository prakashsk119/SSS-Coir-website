import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  buildAdminEnquiryEmail,
  buildCustomerAckEmail,
  deliverEmail,
  getEmailProviderStatus,
} from '@/lib/email/send-rfq';
import {
  buildWhatsAppSummaryText,
  getWhatsAppStatus,
  sendWhatsAppCloudMessage,
} from '@/lib/whatsapp/cloud-api';

export interface OutboxDispatchInput {
  entityType: 'rfq' | 'distributor';
  entityId: string;
  referenceCode: string;
  companyName: string;
  contactName: string;
  email: string;
  phone?: string;
  country: string;
  destinationPort?: string;
  products: string[];
  quantity?: string;
  unit?: string;
  incoterms?: string;
  packaging?: string;
  specNotes?: string;
  sampleRequested?: boolean;
  message?: string;
  submittedAt: string;
}

/**
 * Reliable idempotent notification outbox.
 * Always called AFTER the enquiry record is safely persisted in PostgreSQL.
 * Any email or WhatsApp failure is logged & retryable — never loses the enquiry.
 */
export async function enqueueAndDispatchNotifications(
  input: OutboxDispatchInput
) {
  const supabase = createSupabaseAdminClient();
  const emailCfg = getEmailProviderStatus();
  const waCfg = getWhatsAppStatus();

  const summaryResults = {
    adminNotificationCreated: false,
    adminEmail: 'not_configured' as string,
    customerEmail: 'not_configured' as string,
    whatsapp: 'not_configured' as string,
  };

  if (!supabase) return summaryResults;

  // 1. Persistent Website Admin Notification (triggers Supabase Realtime to admins only)
  const { error: notifErr } = await supabase.from('notifications').insert({
    kind: input.entityType,
    entity_type: input.entityType,
    entity_id: input.entityId,
    reference_code: input.referenceCode,
    title:
      input.entityType === 'distributor'
        ? `New Distributor: ${input.companyName}`
        : `New RFQ: ${input.companyName}`,
    body: `${input.contactName} (${input.country}) requested ${input.products.join(', ')}`,
    company_name: input.companyName,
    customer_name: input.contactName,
    country: input.country,
  });
  if (!notifErr) summaryResults.adminNotificationCreated = true;

  // 2. Admin Email Outbox
  const adminMail = buildAdminEnquiryEmail(input);
  const adminKey = `${input.entityType}:${input.entityId}:admin_email`;
  const { data: adminLog } = await supabase
    .from('notification_delivery_logs')
    .upsert(
      {
        idempotency_key: adminKey,
        channel: 'admin_email',
        entity_type: input.entityType,
        entity_id: input.entityId,
        reference_code: input.referenceCode,
        recipient: emailCfg.recipient,
        subject: adminMail.subject,
        provider: emailCfg.provider,
        payload: { html: adminMail.html, replyTo: input.email },
        status: emailCfg.configured ? 'pending' : 'not_configured',
      },
      { onConflict: 'idempotency_key', ignoreDuplicates: true }
    )
    .select('id, status')
    .maybeSingle();

  if (adminLog && adminLog.status !== 'sent' && adminLog.status !== 'delivered') {
    const res = await deliverEmail({
      to: emailCfg.recipient,
      subject: adminMail.subject,
      html: adminMail.html,
      replyTo: input.email,
    });
    summaryResults.adminEmail = res.status;
    await supabase
      .from('notification_delivery_logs')
      .update({
        status: res.status,
        provider: res.provider,
        external_message_id: res.messageId ?? null,
        attempts: 1,
        last_error: res.error ?? null,
        last_attempt_at: new Date().toISOString(),
        delivered_at: res.status === 'sent' ? new Date().toISOString() : null,
      })
      .eq('id', adminLog.id);

    await supabase.from('crm_activities').insert({
      entity_type: input.entityType,
      entity_id: input.entityId,
      activity_type: res.status === 'sent' ? 'email_sent' : 'email_failed',
      summary:
        res.status === 'sent'
          ? `Admin alert email sent to ${emailCfg.recipient}`
          : res.status === 'not_configured'
          ? 'Admin alert email skipped (email provider not configured)'
          : `Admin alert email failed: ${res.error}`,
    });
  }

  // 3. Customer Acknowledgement Email Outbox
  const custMail = buildCustomerAckEmail(input);
  const custKey = `${input.entityType}:${input.entityId}:customer_email`;
  const { data: custLog } = await supabase
    .from('notification_delivery_logs')
    .upsert(
      {
        idempotency_key: custKey,
        channel: 'customer_email',
        entity_type: input.entityType,
        entity_id: input.entityId,
        reference_code: input.referenceCode,
        recipient: input.email,
        subject: custMail.subject,
        provider: emailCfg.provider,
        payload: { html: custMail.html },
        status: emailCfg.configured ? 'pending' : 'not_configured',
      },
      { onConflict: 'idempotency_key', ignoreDuplicates: true }
    )
    .select('id, status')
    .maybeSingle();

  if (custLog && custLog.status !== 'sent' && custLog.status !== 'delivered') {
    const res = await deliverEmail({
      to: input.email,
      subject: custMail.subject,
      html: custMail.html,
    });
    summaryResults.customerEmail = res.status;
    await supabase
      .from('notification_delivery_logs')
      .update({
        status: res.status,
        provider: res.provider,
        external_message_id: res.messageId ?? null,
        attempts: 1,
        last_error: res.error ?? null,
        last_attempt_at: new Date().toISOString(),
        delivered_at: res.status === 'sent' ? new Date().toISOString() : null,
      })
      .eq('id', custLog.id);
  }

  // 4. Official Meta WhatsApp Cloud API Outbox
  const waText = buildWhatsAppSummaryText(input);
  const waKey = `${input.entityType}:${input.entityId}:whatsapp`;
  const waTemplateParams = [
    input.referenceCode,
    input.companyName,
    input.contactName,
    input.country,
    input.products.join(', '),
  ];

  const { data: waLog } = await supabase
    .from('notification_delivery_logs')
    .upsert(
      {
        idempotency_key: waKey,
        channel: 'whatsapp',
        entity_type: input.entityType,
        entity_id: input.entityId,
        reference_code: input.referenceCode,
        recipient: waCfg.recipient,
        subject: input.referenceCode,
        provider: waCfg.configured ? 'meta_cloud_api' : 'none',
        payload: { textBody: waText, templateParams: waTemplateParams },
        status: waCfg.configured ? 'pending' : 'not_configured',
      },
      { onConflict: 'idempotency_key', ignoreDuplicates: true }
    )
    .select('id, status')
    .maybeSingle();

  if (waLog && waLog.status !== 'sent' && waLog.status !== 'delivered') {
    const res = await sendWhatsAppCloudMessage({
      to: waCfg.recipient,
      textBody: waText,
      templateParams: waTemplateParams,
    });
    summaryResults.whatsapp = res.status;
    await supabase
      .from('notification_delivery_logs')
      .update({
        status: res.status,
        provider: res.provider,
        external_message_id: res.messageId ?? null,
        attempts: 1,
        last_error: res.error ?? null,
        last_attempt_at: new Date().toISOString(),
        delivered_at: res.status === 'sent' ? new Date().toISOString() : null,
      })
      .eq('id', waLog.id);
  }

  return summaryResults;
}

/**
 * Retry a single failed or pending outbox log entry.
 */
export async function retryDeliveryLog(logId: string) {
  const supabase = createSupabaseAdminClient();
  if (!supabase) return { ok: false, error: 'Supabase not configured' };

  const { data: log, error } = await supabase
    .from('notification_delivery_logs')
    .select('*')
    .eq('id', logId)
    .single();

  if (error || !log) return { ok: false, error: 'Delivery log not found' };

  const payload = (log.payload ?? {}) as {
    html?: string;
    replyTo?: string;
    textBody?: string;
    templateParams?: string[];
  };

  let result: { status: string; provider: string; messageId?: string; error?: string };

  if (log.channel === 'admin_email' || log.channel === 'customer_email') {
    result = await deliverEmail({
      to: log.recipient,
      subject: log.subject || `SSS Coir Notification – ${log.reference_code || ''}`,
      html: payload.html || '<p>Notification retry</p>',
      replyTo: payload.replyTo,
    });
  } else if (log.channel === 'whatsapp') {
    result = await sendWhatsAppCloudMessage({
      to: log.recipient,
      textBody: payload.textBody || `Enquiry ${log.reference_code || ''}`,
      templateParams: payload.templateParams,
    });
  } else {
    return { ok: false, error: 'Channel cannot be retried' };
  }

  await supabase
    .from('notification_delivery_logs')
    .update({
      status: result.status,
      provider: result.provider,
      external_message_id: result.messageId ?? null,
      attempts: Number(log.attempts ?? 0) + 1,
      last_error: result.error ?? null,
      last_attempt_at: new Date().toISOString(),
      delivered_at: result.status === 'sent' ? new Date().toISOString() : null,
    })
    .eq('id', log.id);

  return { ok: result.status === 'sent', status: result.status, error: result.error };
}
