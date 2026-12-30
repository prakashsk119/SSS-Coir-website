import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Mail, MapPin, MessageCircle, ArrowUpRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getPageSections, getProducts, getSiteSettings } from '@/lib/cms/queries';
import { getLocalized } from '@/lib/types/cms';
import { formatWhatsAppHref } from '@/lib/utils';
import { RfqFormClient } from '@/components/RfqFormClient';
import { CopyButton } from '@/components/CopyButton';
import { Reveal } from '@/components/Reveal';

export const metadata: Metadata = {
  title: 'Contact & RFQ',
  description:
    'Request a quotation from SSS & COMPANY (SSS Coir), Pollachi, Tamil Nadu, India. Email info@ssscoir.com or WhatsApp +91 99766 44440.',
};

export default async function ContactPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ product?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);

  const [t, settings, products, sections] = await Promise.all([
    getTranslations('contact'),
    getSiteSettings(),
    getProducts(),
    getPageSections('contact'),
  ]);

  const intro = sections.find((s) => s.sectionKey === 'intro');

  return (
    <div className="bg-ivory text-obsidian pt-36 pb-28 lg:pt-44 lg:pb-36">
      <div className="editorial-container">
        <Reveal className="max-w-3xl">
          <p className="eyebrow">
            <span className="h-[1px] w-8 bg-gold-600" />
            <span>{t('eyebrow')}</span>
          </p>
          <h1 className="mt-6 font-serif text-5xl font-light leading-[1.02] tracking-[-0.02em] text-obsidian sm:text-7xl">
            {t('title')}
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-obsidian/70 sm:text-lg">
            {getLocalized(intro?.body, locale, t('subtitle'))}
          </p>
        </Reveal>

        <div className="mt-16 grid gap-12 lg:grid-cols-12 lg:items-start">
          {/* Left Refined Business Contact Card */}
          <div className="space-y-6 lg:col-span-4">
            <Reveal>
              <div className="rounded-[1.75rem] border border-gold/25 bg-obsidian p-8 text-ivory shadow-luxury-dark">
                <p className="eyebrow-light">{t('directTitle')}</p>
                <div className="mt-8 space-y-7">
                  <div className="border-b border-ivory/10 pb-6">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold">
                        <Mail className="h-3.5 w-3.5" />
                        {t('emailLabel')}
                      </span>
                      <CopyButton value={settings.email} />
                    </div>
                    <a
                      href={`mailto:${settings.email}`}
                      className="mt-2.5 block font-serif text-2xl font-normal text-ivory transition-colors hover:text-gold break-all"
                    >
                      {settings.email}
                    </a>
                  </div>

                  <div className="border-b border-ivory/10 pb-6">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold">
                        <MessageCircle className="h-3.5 w-3.5" />
                        {t('whatsappLabel')}
                      </span>
                      <CopyButton value={settings.whatsapp} />
                    </div>
                    <p className="mt-2.5 font-serif text-2xl font-normal text-ivory">
                      {settings.whatsapp}
                    </p>
                    <a
                      href={formatWhatsAppHref(
                        settings.whatsapp,
                        'Hello SSS Coir, I would like to request a quote for coconut coir products.'
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-5 inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-obsidian transition-colors hover:bg-gold-300"
                    >
                      <span>{t('chatWhatsApp')}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  <div>
                    <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold">
                      <MapPin className="h-3.5 w-3.5" />
                      {t('locationLabel')}
                    </span>
                    <p className="mt-2.5 font-serif text-2xl font-normal text-ivory">
                      {settings.location}
                    </p>
                    <p className="mt-1.5 text-xs tracking-wide text-sage">
                      {settings.companyName} · {settings.brandName}
                    </p>
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="rounded-[1.5rem] border border-forest/10 bg-white p-7 text-xs leading-relaxed text-obsidian/70">
                <p className="font-semibold uppercase tracking-[0.22em] text-obsidian">
                  Helpful Details to Include
                </p>
                <ul className="mt-4 space-y-2.5 list-disc list-inside marker:text-gold-600">
                  <li>Product category and target format</li>
                  <li>Destination country and port of discharge</li>
                  <li>Estimated volume and preferred Incoterms</li>
                  <li>Any EC, moisture, or custom packaging notes</li>
                </ul>
              </div>
            </Reveal>
          </div>

          {/* Right Minimal Luxury RFQ Form */}
          <div className="lg:col-span-8">
            <RfqFormClient products={products} preselectedSlug={sp.product} />
          </div>
        </div>
      </div>
    </div>
  );
}
