import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import type { RfqInput } from '@/lib/validation/rfq';

export interface EmailSendResult {
  sent: boolean;
  provider: 'resend' | 'smtp' | 'none';
  error?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildAdminHtml(referenceCode: string, data: RfqInput): string {
  const row = (label: string, val?: string | boolean) => {
    const display =
      typeof val === 'boolean' ? (val ? 'Yes' : 'No') : val?.trim() || '—';
    return `
      <tr>
        <td style="padding:10px 14px;border-bottom:1px solid #e7e0d2;font-weight:600;color:#12372A;width:36%;">${escapeHtml(label)}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #e7e0d2;color:#2c3531;">${escapeHtml(display)}</td>
      </tr>`;
  };

  return `
    <div style="font-family:Manrope,Arial,sans-serif;background:#F5F1E8;padding:32px;">
      <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #DDD2BC;border-radius:16px;overflow:hidden;">
        <div style="background:#12372A;color:#F5F1E8;padding:24px 28px;">
          <p style="margin:0 0 6px;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#C4A46B;">SSS &amp; COMPANY — New Export Inquiry</p>
          <h1 style="margin:0;font-family:Georgia,serif;font-size:24px;font-weight:600;">RFQ ${escapeHtml(referenceCode)}</h1>
        </div>
        <div style="padding:24px 28px;">
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            ${row('Company', data.companyName)}
            ${row('Contact Person', data.contactName)}
            ${row('Business Email', data.email)}
            ${row('Phone / WhatsApp', data.phone)}
            ${row('Country', data.country)}
            ${row('Destination Port', data.destinationPort)}
            ${row('Products', data.productsOfInterest.join(', '))}
            ${row('Quantity', [data.quantity, data.unit].filter(Boolean).join(' '))}
            ${row('Incoterms', data.incoterms)}
            ${row('Packaging', data.packagingPreference)}
            ${row('Specification Notes', data.specificationNotes)}
            ${row('Sample Requested', data.sampleRequested)}
            ${row('Message', data.message)}
          </table>
        </div>
      </div>
    </div>
  `;
}

function buildBuyerHtml(referenceCode: string, data: RfqInput): string {
  return `
    <div style="font-family:Manrope,Arial,sans-serif;background:#F5F1E8;padding:32px;">
      <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #DDD2BC;border-radius:16px;overflow:hidden;">
        <div style="background:#12372A;color:#F5F1E8;padding:24px 28px;">
          <p style="margin:0 0 6px;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#C4A46B;">SSS Coir · Pollachi, India</p>
          <h1 style="margin:0;font-family:Georgia,serif;font-size:22px;font-weight:600;">Thank you for your inquiry</h1>
        </div>
        <div style="padding:24px 28px;color:#24332d;font-size:14px;line-height:1.7;">
          <p>Dear ${escapeHtml(data.contactName)},</p>
          <p>We have received your Request for Quotation for <strong>${escapeHtml(data.companyName)}</strong> under reference <strong>${escapeHtml(referenceCode)}</strong>.</p>
          <p>Products noted: <strong>${escapeHtml(data.productsOfInterest.join(', '))}</strong></p>
          <p>Our export desk in Pollachi, Tamil Nadu will review your requirements and follow up directly with product availability, specification confirmation, and quotation details.</p>
          <p style="margin-top:20px;">For urgent coordination, you may also reach us on WhatsApp at <strong>+91 99766 44440</strong> or reply to <a href="mailto:info@ssscoir.com" style="color:#12372A;">info@ssscoir.com</a>.</p>
          <p style="margin-top:24px;color:#563922;">Warm regards,<br/><strong>SSS &amp; COMPANY (SSS Coir)</strong><br/>Pollachi, Tamil Nadu, India · ssscoir.com</p>
        </div>
      </div>
    </div>
  `;
}

export async function sendRfqEmails(
  referenceCode: string,
  data: RfqInput
): Promise<EmailSendResult> {
  const from = process.env.EMAIL_FROM || 'SSS Coir <info@ssscoir.com>';
  const notifyTo = process.env.RFQ_NOTIFY_TO || 'info@ssscoir.com';
  const adminSubject = `New RFQ ${referenceCode} — ${data.companyName} (${data.country})`;
  const buyerSubject = `RFQ Received (${referenceCode}) — SSS & COMPANY`;
  const adminHtml = buildAdminHtml(referenceCode, data);
  const buyerHtml = buildBuyerHtml(referenceCode, data);

  // Option A: Resend
  if (process.env.RESEND_API_KEY) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      await resend.emails.send({
        from,
        to: [notifyTo],
        replyTo: data.email,
        subject: adminSubject,
        html: adminHtml,
      });
      await resend.emails.send({
        from,
        to: [data.email],
        subject: buyerSubject,
        html: buyerHtml,
      });
      return { sent: true, provider: 'resend' };
    } catch (err) {
      return {
        sent: false,
        provider: 'resend',
        error: err instanceof Error ? err.message : 'Resend delivery failed',
      };
    }
  }

  // Option B: Configurable SMTP
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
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
      await transporter.sendMail({
        from,
        to: notifyTo,
        replyTo: data.email,
        subject: adminSubject,
        html: adminHtml,
      });
      await transporter.sendMail({
        from,
        to: data.email,
        subject: buyerSubject,
        html: buyerHtml,
      });
      return { sent: true, provider: 'smtp' };
    } catch (err) {
      return {
        sent: false,
        provider: 'smtp',
        error: err instanceof Error ? err.message : 'SMTP delivery failed',
      };
    }
  }

  // No mail provider configured yet
  return { sent: false, provider: 'none' };
}
