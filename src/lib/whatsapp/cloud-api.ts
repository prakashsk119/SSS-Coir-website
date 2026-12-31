/**
 * Official Meta WhatsApp Cloud API Integration (server-side only).
 * Never uses unofficial scraping or WhatsApp Web automation libraries.
 */

export interface WhatsAppConfigStatus {
  configured: boolean;
  recipient: string;
  phoneNumberIdSet: boolean;
  templateName: string | null;
  graphVersion: string;
}

export interface WhatsAppSendResult {
  status: 'sent' | 'failed' | 'not_configured';
  provider: 'meta_cloud_api' | 'none';
  messageId?: string;
  error?: string;
}

export function getWhatsAppStatus(): WhatsAppConfigStatus {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const recipient = (
    process.env.WHATSAPP_RECIPIENT_NUMBER || '919976644440'
  ).replace(/[^\d]/g, '');
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME?.trim() || null;
  const graphVersion = process.env.WHATSAPP_GRAPH_VERSION?.trim() || 'v21.0';

  return {
    configured: Boolean(token && phoneId && recipient),
    recipient,
    phoneNumberIdSet: Boolean(phoneId),
    templateName,
    graphVersion,
  };
}

export function buildWhatsAppSummaryText(params: {
  referenceCode: string;
  companyName: string;
  contactName: string;
  country: string;
  products: string[];
  quantity?: string;
  unit?: string;
  email: string;
  entityId: string;
  entityType: 'rfq' | 'distributor';
}): string {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ssscoir.com';
  const viewUrl = `${siteUrl}/admin?tab=${
    params.entityType === 'distributor' ? 'distributors' : 'enquiries'
  }&id=${encodeURIComponent(params.entityId)}`;

  return [
    params.entityType === 'distributor'
      ? 'New SSS Coir Distributor Registration'
      : 'New SSS Coir Enquiry',
    `Reference: ${params.referenceCode}`,
    `Company: ${params.companyName}`,
    `Customer: ${params.contactName}`,
    `Country: ${params.country}`,
    `Products: ${params.products.join(', ')}`,
    `Quantity: ${[params.quantity, params.unit].filter(Boolean).join(' ') || 'To Discuss'}`,
    `Email: ${params.email}`,
    `View enquiry: ${viewUrl}`,
  ].join('\n');
}

export async function sendWhatsAppCloudMessage(params: {
  to?: string;
  textBody: string;
  templateParams?: string[];
}): Promise<WhatsAppSendResult> {
  const status = getWhatsAppStatus();
  if (!status.configured) {
    return {
      status: 'not_configured',
      provider: 'none',
      error:
        'Meta WhatsApp Cloud API credentials (WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID) are not configured.',
    };
  }

  const recipient = (params.to || status.recipient).replace(/[^\d]/g, '');
  const endpoint = `https://graph.facebook.com/${status.graphVersion}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;

  // Use approved template when WHATSAPP_TEMPLATE_NAME is configured
  const body = status.templateName
    ? {
        messaging_product: 'whatsapp',
        to: recipient,
        type: 'template',
        template: {
          name: status.templateName,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || 'en' },
          components:
            params.templateParams && params.templateParams.length > 0
              ? [
                  {
                    type: 'body',
                    parameters: params.templateParams.map((text) => ({
                      type: 'text',
                      text: text.slice(0, 1000),
                    })),
                  },
                ]
              : [],
        },
      }
    : {
        messaging_product: 'whatsapp',
        to: recipient,
        type: 'text',
        text: { preview_url: true, body: params.textBody.slice(0, 4096) },
      };

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const json = (await res.json()) as {
      messages?: { id?: string }[];
      error?: { message?: string };
    };

    if (!res.ok) {
      return {
        status: 'failed',
        provider: 'meta_cloud_api',
        error: json.error?.message || `HTTP ${res.status} from Meta Graph API`,
      };
    }

    return {
      status: 'sent',
      provider: 'meta_cloud_api',
      messageId: json.messages?.[0]?.id,
    };
  } catch (err) {
    return {
      status: 'failed',
      provider: 'meta_cloud_api',
      error:
        err instanceof Error ? err.message : 'Meta WhatsApp API request failed',
    };
  }
}
