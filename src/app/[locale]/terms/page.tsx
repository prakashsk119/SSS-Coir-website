import { setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { getSiteSettings } from '@/lib/cms/queries';

export const metadata: Metadata = {
  title: 'Terms of Use',
};

export default async function TermsPage({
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
            Terms of Use
          </h1>
          <p className="mt-3 text-sm text-forest/60">
            {settings.companyName} ({settings.brandName}) · {settings.location}
          </p>
        </div>

        <section className="space-y-4 text-sm leading-relaxed text-forest/80">
          <h2 className="font-serif text-2xl text-forest">
            1. Informational Content
          </h2>
          <p>
            Information displayed on {settings.domain} is provided for general
            commercial introduction. Product descriptions, parameters, and the
            volume estimator tool do not constitute a binding offer, specification
            guarantee, or contract of sale.
          </p>

          <h2 className="font-serif text-2xl text-forest">
            2. Quotations &amp; Orders
          </h2>
          <p>
            Final pricing, Incoterms, product specifications, EC/moisture values,
            packaging counts, lead times, and shipping terms are confirmed strictly
            through written quotation and mutually signed purchase agreements.
          </p>

          <h2 className="font-serif text-2xl text-forest">
            3. Intellectual Property
          </h2>
          <p>
            All brand assets, text, graphics, and site design elements published on
            this website belong to {settings.companyName} unless otherwise noted.
          </p>

          <h2 className="font-serif text-2xl text-forest">
            4. Contact
          </h2>
          <p>
            Questions regarding these terms may be sent to{' '}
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
