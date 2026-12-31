import nodemailer from 'nodemailer';
import { Resend } from 'resend';

export interface EmailProviderStatus {
  configured: boolean;
  provider: 'resend' | 'smtp' | 'none';
  from: string;
  recipient: string;
}

export interface EmailResult {
  status: 'sent' | 'failed' | 'not_configured';
  provider: 'resend' | 'smtp' | 'none';
  messageId?: string;
  error?: string;
}

export function getEmailProviderStatus(): EmailProviderStatus {
  const from = process.env.EMAIL_FROM || 'SSS Coir <info@ssscoir.com>';
  const recipient =
    process.env.ADMIN_NOTIFICATION_EMAIL ||
    process.env.RFQ_NOTIFY_TO ||
    'info@ssscoir.com';

  if (process.env.RESEND_API_KEY) {
    return { configured: true, provider: 'resend', from, recipient };
  }
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return { configured: true, provider: 'smtp', from, recipient };
  }
  return { configured: false, provider: 'none', from, recipient };
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function deliverEmail(params: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}): Promise<EmailResult> {
  const status = getEmailProviderStatus();
  if (!status.configured) {
    return {
      status: 'not_configured',
      provider: 'none',
      error: 'Set RESEND_API_KEY or SMTP_* variables in environment.',
    };
  }

  if (status.provider === 'resend') {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const { data, error } = await resend.emails.send({
        from: status.from,
        to: [params.to],
        replyTo: params.replyTo,
        subject: params.subject,
        html: params.html,
      });
      if (error) {
        return { status: 'failed', provider: 'resend', error: error.message };
      }
      return { status: 'sent', provider: 'resend', messageId: data?.id };
    } catch (err) {
      return {
        status: 'failed',
        provider: 'resend',
        error: err instanceof Error ? err.message : 'Resend delivery error',
      };
    }
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    const info = await transporter.sendMail({
      from: status.from,
      to: params.to,
      replyTo: params.replyTo,
      subject: params.subject,
      html: params.html,
    });
    return { status: 'sent', provider: 'smtp', messageId: info.messageId };
  } catch (err) {
    return {
      status: 'failed',
      provider: 'smtp',
      error: err instanceof Error ? err.message : 'SMTP delivery error',
    };
  }
}

export function buildAdminEnquiryEmail(params: {
  referenceCode: string;
  entityType: 'rfq' | 'distributor';
  entityId: string;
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
}): { subject: string; html: string } {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ssscoir.com';
  const adminLink = `${siteUrl}/admin?tab=${
    params.entityType === 'distributor' ? 'distributors' : 'enquiries'
  }&id=${encodeURIComponent(params.entityId)}`;

  const subject =
    params.entityType === 'distributor'
      ? `New Distributor Registration – ${params.referenceCode}`
      : `New International RFQ – ${params.referenceCode}`;

  const row = (label: string, val?: string | boolean) => {
    const display =
      typeof val === 'boolean' ? (val ? 'Yes' : 'No') : val?.trim() || '—';
    return `
      <tr>
        <td style="padding:11px 16px;border-bottom:1px solid #E2DAC9;font-weight:600;color:#102E23;width:36%;font-size:13px;">${escapeHtml(label)}</td>
        <td style="padding:11px 16px;border-bottom:1px solid #E2DAC9;color:#1D2E27;font-size:13px;">${escapeHtml(display)}</td>
      </tr>`;
  };

  const html = `
    <div style="margin:0;padding:32px 16px;background:#F8F5ED;font-family:Manrope,Arial,sans-serif;">
      <div style="max-width:640px;margin:0 auto;background:#FFFFFF;border:1px solid #D4B478;border-radius:18px;overflow:hidden;">
        <div style="background:#071A14;padding:28px 32px;border-bottom:2px solid #D4B478;">
          <p style="margin:0 0 6px;font-size:10px;letter-spacing:0.26em;text-transform:uppercase;color:#D4B478;font-weight:700;">SSS &amp; COMPANY · SSS Coir</p>
          <h1 style="margin:0;font-family:Georgia,serif;font-size:26px;font-weight:500;color:#F8F5ED;">${escapeHtml(subject)}</h1>
          <p style="margin:8px 0 0;font-size:12px;color:#A6B5AB;">Submitted ${escapeHtml(new Date(params.submittedAt).toUTCString())}</p>
        </div>
        <div style="padding:26px 32px;">
          <table style="width:100%;border-collapse:collapse;">
            ${row('Reference', params.referenceCode)}
            ${row('Company Name', params.companyName)}
            ${row('Contact Person', params.contactName)}
            ${row('Business Email', params.email)}
            ${row('WhatsApp / Phone', params.phone)}
            ${row('Destination Country', params.country)}
            ${row('Destination Port', params.destinationPort)}
            ${row('Selected Products', params.products.join(', '))}
            ${row('Target Quantity', [params.quantity, params.unit].filter(Boolean).join(' '))}
            ${row('Incoterms', params.incoterms)}
            ${row('Packaging', params.packaging)}
            ${row('EC / Moisture / Grade', params.specNotes)}
            ${params.entityType === 'rfq' ? row('Sample Requested', params.sampleRequested) : ''}
            ${row('Additional Notes', params.message)}
          </table>
          <div style="margin-top:26px;text-align:center;">
            <a href="${escapeHtml(adminLink)}" style="display:inline-block;background:#D4B478;color:#071A14;text-decoration:none;padding:13px 28px;border-radius:999px;font-size:12px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;">View Enquiry in Admin Panel</a>
          </div>
        </div>
        <div style="background:#102E23;padding:16px 32px;text-align:center;color:#A6B5AB;font-size:11px;">
          SSS &amp; COMPANY · Pollachi, Tamil Nadu, India · ssscoir.com
        </div>
      </div>
    </div>
  `;

  return { subject, html };
}

export function buildCustomerAckEmail(params: {
  referenceCode: string;
  contactName: string;
  companyName: string;
  products: string[];
  entityType: 'rfq' | 'distributor';
}): { subject: string; html: string } {
  const subject = `Thank You for Your Enquiry – ${params.referenceCode}`;
  const intro =
    params.entityType === 'distributor'
      ? 'We have received your distributor registration'
      : 'We have received your Request for Quotation';

  const html = `
    <div style="margin:0;padding:32px 16px;background:#F8F5ED;font-family:Manrope,Arial,sans-serif;">
      <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #D4B478;border-radius:18px;overflow:hidden;">
        <div style="background:#071A14;padding:28px 32px;border-bottom:2px solid #D4B478;">
          <p style="margin:0 0 6px;font-size:10px;letter-spacing:0.26em;text-transform:uppercase;color:#D4B478;font-weight:700;">SSS Coir · Pollachi, India</p>
          <h1 style="margin:0;font-family:Georgia,serif;font-size:24px;font-weight:500;color:#F8F5ED;">Enquiry Confirmed</h1>
        </div>
        <div style="padding:28px 32px;color:#1D2E27;font-size:14px;line-height:1.7;">
          <p style="margin-top:0;">Dear ${escapeHtml(params.contactName)},</p>
          <p>${escapeHtml(intro)} for <strong>${escapeHtml(params.companyName)}</strong>.</p>
          <div style="margin:20px 0;padding:16px 20px;background:#F8F5ED;border:1px solid #D4B478;border-radius:12px;">
            <p style="margin:0;font-size:10px;letter-spacing:0.22em;text-transform:uppercase;color:#967640;font-weight:700;">Your Reference Number</p>
            <p style="margin:6px 0 0;font-family:Georgia,serif;font-size:22px;color:#071A14;font-weight:600;">${escapeHtml(params.referenceCode)}</p>
          </div>
          <p>Products noted: <strong>${escapeHtml(params.products.join(', '))}</strong></p>
          <p>Our export desk in Pollachi, Tamil Nadu will review your details and follow up directly with product availability, specification confirmation, and next steps.</p>
          <p style="margin-top:22px;">For urgent correspondence, contact us directly:<br/>
            Email: <a href="mailto:info@ssscoir.com" style="color:#102E23;font-weight:600;">info@ssscoir.com</a><br/>
            WhatsApp: <strong>+91 99766 44440</strong></p>
          <p style="margin-top:24px;color:#654229;">Warm regards,<br/><strong>SSS &amp; COMPANY (SSS Coir)</strong><br/>Pollachi, Tamil Nadu, India · https://ssscoir.com</p>
        </div>
      </div>
    </div>
  `;

  return { subject, html };
}
