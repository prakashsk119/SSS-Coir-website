import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowUpRight, Mail, MessageCircle } from 'lucide-react';
import type { Metadata } from 'next';
import { Link } from '@/i18n/navigation';
import {
  getPageSections,
  getProductCategories,
  getProducts,
  getSiteSettings,
} from '@/lib/cms/queries';
import { HomeHeroClient } from '@/components/HomeHeroClient';
import { HomeStorySection } from '@/components/HomeStorySection';
import { HomeProductPreview } from '@/components/HomeProductPreview';
import { HomeOriginGlobeSection } from '@/components/HomeOriginGlobeSection';
import { AnimatedDivider } from '@/components/AnimatedDivider';
import { WordReveal } from '@/components/WordReveal';
import { Reveal } from '@/components/Reveal';
import { MagneticButton } from '@/components/MagneticButton';
import { formatWhatsAppHref } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'SSS Coir | Rooted in Nature. Connected to the World.',
  description:
    'Discover coconut coir solutions for international business requirements from SSS & COMPANY (SSS Coir), Pollachi, Tamil Nadu, India.',
};

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, settings, categories, featuredProducts, sections] =
    await Promise.all([
      getTranslations('home'),
      getSiteSettings(),
      getProductCategories(),
      getProducts({ featuredOnly: true }),
      getPageSections('home'),
    ]);

  const storySection = sections.find((s) => s.sectionKey === 'story');

  const steps = [
    { num: '01', title: t('step1Title'), body: t('step1Body') },
    { num: '02', title: t('step2Title'), body: t('step2Body') },
    { num: '03', title: t('step3Title'), body: t('step3Body') },
    { num: '04', title: t('step4Title'), body: t('step4Body') },
  ];

  return (
    <div className="bg-obsidian text-ivory">
      {/* 1. Full-screen Dark Emerald Hero (45% text / 55% visual stage) */}
      <HomeHeroClient settings={settings} />

      {/* 2. Scroll-linked Material Story (Deep Emerald #102E23) */}
      <HomeStorySection section={storySection} />

      {/* 3. Product Preview (Obsidian #071A14) */}
      <section className="relative border-t border-ivory/10 bg-obsidian py-28 lg:py-36">
        <div className="editorial-container">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <Reveal className="max-w-2xl">
              <p className="eyebrow-light">
                <span className="h-[1px] w-8 bg-gold" />
                <span>{t('previewEyebrow')}</span>
              </p>
              <WordReveal
                text={t('previewTitle')}
                className="mt-5 font-serif text-4xl font-light leading-[1.06] tracking-[-0.015em] text-ivory sm:text-6xl"
              />
              <p className="mt-5 text-base leading-relaxed text-sage">
                {t('previewBody')}
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <MagneticButton>
                <Link href="/products" className="btn-outline-light">
                  <span>Explore All Products</span>
                  <ArrowUpRight className="h-4 w-4 text-gold" />
                </Link>
              </MagneticButton>
            </Reveal>
          </div>

          <div className="mt-16">
            <HomeProductPreview
              products={featuredProducts}
              categories={categories}
            />
          </div>
        </div>
      </section>

      <AnimatedDivider tone="dark" className="py-1" />

      {/* 4. Transparent Workflow (Emerald Deep #102E23) */}
      <section className="border-t border-ivory/10 bg-emerald-deep py-28 lg:py-36">
        <div className="editorial-container">
          <Reveal className="max-w-2xl">
            <p className="eyebrow-light">
              <span className="h-[1px] w-8 bg-gold" />
              <span>{t('processEyebrow')}</span>
            </p>
            <WordReveal
              text={t('processTitle')}
              className="mt-5 font-serif text-4xl font-light leading-[1.06] tracking-[-0.015em] text-ivory sm:text-6xl"
            />
          </Reveal>

          <div className="mt-16 grid gap-px overflow-hidden rounded-[1.75rem] border border-ivory/10 bg-ivory/10 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <Reveal key={step.num} delay={i * 0.08} className="h-full">
                <div className="group flex h-full flex-col bg-obsidian/80 p-8 transition-colors duration-500 hover:bg-emerald-surface">
                  <span className="font-serif text-4xl font-light text-gold">
                    {step.num}
                  </span>
                  <h3 className="mt-8 font-serif text-2xl font-normal text-ivory transition-colors group-hover:text-gold">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-sage">
                    {step.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Pollachi Origin Panorama + Interactive 3D Globe */}
      <HomeOriginGlobeSection companyName={settings.companyName} />

      {/* 6. Closing Champagne-Gold Accent RFQ Band */}
      <section className="border-t border-ivory/10 bg-emerald-deep py-24 lg:py-32">
        <div className="editorial-container">
          <Reveal>
            <div className="rounded-[2rem] border border-gold/25 bg-obsidian p-10 shadow-luxury-dark lg:p-16">
              <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-7">
                  <p className="eyebrow-light">
                    <span className="h-[1px] w-8 bg-gold" />
                    <span>{t('ctaEyebrow')}</span>
                  </p>
                  <h2 className="mt-5 font-serif text-4xl font-light leading-[1.08] text-ivory sm:text-5xl">
                    {t('ctaTitle')}
                  </h2>
                  <p className="mt-5 max-w-xl text-base leading-relaxed text-sage">
                    {t('ctaBody')}
                  </p>
                </div>
                <div className="flex flex-col gap-3.5 sm:flex-row lg:col-span-5 lg:flex-col lg:items-end">
                  <MagneticButton className="w-full lg:w-auto">
                    <Link
                      href="/contact"
                      className="btn-gold w-full justify-center lg:min-w-[260px]"
                    >
                      <span>Request a Quote</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </MagneticButton>
                  <div className="flex w-full gap-3 lg:w-auto">
                    <a
                      href={formatWhatsAppHref(
                        settings.whatsapp,
                        'Hello SSS Coir, I would like to request product information and a quote.'
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-outline-light flex-1 justify-center px-5"
                    >
                      <MessageCircle className="h-4 w-4 text-gold" />
                      <span>WhatsApp</span>
                    </a>
                    <a
                      href={`mailto:${settings.email}`}
                      className="btn-outline-light flex-1 justify-center px-5"
                    >
                      <Mail className="h-4 w-4 text-gold" />
                      <span>Email</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
