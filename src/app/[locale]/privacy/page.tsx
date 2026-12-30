import { setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { getSiteSettings } from '@/lib/cms/queries';

export const metadata: Metadata = {
  title: 'Privacy Policy',
};

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSiteSettings();

  return (
    <div className="bg-ivory text-obsidian pt-36 pb-24 lg:pt-44">
      <div className="editorial-container max-w-3xl space-y-8">
        <div>
          <p className="eyebrow">Legal Notice</p>
          <h1 className="mt-4 font-serif text-4xl font-medium text-forest sm:text-5xl">
            Privacy Policy
          </h1>
          <p className="mt-3 text-sm text-forest/60">
            Applies to {settings.companyName} ({settings.brandName}) ·{' '}
            {settings.domain}
          </p>
        </div>

        <section className="space-y-4 text-sm leading-relaxed text-forest/80">
          <h2 className="font-serif text-2xl text-forest">
            1. Information We Collect
          </h2>
          <p>
            When you submit a Request for Quotation (RFQ) or contact us via email
            or WhatsApp, we collect the business contact details you voluntarily
            provide, such as your name, company name, business email address, phone
            or WhatsApp number, destination country, port, and product requirements.
          </p>

          <h2 className="font-serif text-2xl text-forest">
            2. How We Use Your Information
          </h2>
          <p>
            Information submitted through this website is used solely to review your
            inquiry, coordinate sample requests, prepare commercial quotations, and
            communicate regarding potential or ongoing business orders. We do not
            sell or rent contact data to third parties.
          </p>

          <h2 className="font-serif text-2xl text-forest">
            3. Storage &amp; Security
          </h2>
          <p>
            Inquiry records and website content are stored using access-controlled
            cloud database infrastructure (Supabase) and transmitted via encrypted
            connections. Access to RFQ inquiries is restricted to authorized
            personnel.
          </p>

          <h2 className="font-serif text-2xl text-forest">
            4. Your Rights &amp; Contact
          </h2>
          <p>
            To request access to, correction of, or deletion of your inquiry data,
            please contact us at{' '}
            <a
              href={`mailto:${settings.email}`}
              className="font-semibold text-forest underline underline-offset-4"
            >
              {settings.email}
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
