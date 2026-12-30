import { getTranslations, setRequestLocale } from 'next-intl/server';
import {
  ArrowUpRight,
  Compass,
  Layers,
  Leaf,
  MessageSquare,
} from 'lucide-react';
import type { Metadata } from 'next';
import { Link } from '@/i18n/navigation';
import { getPageSections, getSiteSettings } from '@/lib/cms/queries';
import { getLocalized } from '@/lib/types/cms';
import { Reveal } from '@/components/Reveal';
import { MaskedImageReveal } from '@/components/MaskedImageReveal';
import { AboutTimeline } from '@/components/AboutTimeline';
import { AboutGalleryLightbox } from '@/components/AboutGalleryLightbox';
import { MagneticButton } from '@/components/MagneticButton';

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Learn about SSS & COMPANY (SSS Coir), operating from Pollachi, Tamil Nadu, India for international coconut coir buyers.',
};

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, settings, sections] = await Promise.all([
    getTranslations('about'),
    getSiteSettings(),
    getPageSections('about'),
  ]);

  const philosophy = sections.find((s) => s.sectionKey === 'philosophy');

  const pillars = [
    { icon: Layers, title: t('pillar1Title'), body: t('pillar1Body') },
    { icon: Leaf, title: t('pillar2Title'), body: t('pillar2Body') },
    { icon: MessageSquare, title: t('pillar3Title'), body: t('pillar3Body') },
    { icon: Compass, title: t('pillar4Title'), body: t('pillar4Body') },
  ];

  return (
    <div className="bg-ivory text-obsidian">
      {/* 1. Editorial Warm Ivory Hero */}
      <section className="editorial-container pt-36 pb-20 lg:pt-44 lg:pb-24">
        <Reveal className="max-w-3xl">
          <p className="eyebrow">
            <span className="h-[1px] w-8 bg-gold-600" />
            <span>{t('eyebrow')}</span>
          </p>
          <h1 className="mt-6 font-serif text-5xl font-light leading-[1.02] tracking-[-0.02em] text-obsidian sm:text-7xl">
            {t('title')}
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-obsidian/70 sm:text-lg">
            {t('subtitle')}
          </p>
        </Reveal>

        {/* Full-width Masked Editorial Panorama */}
        <div className="mt-16">
          <MaskedImageReveal
            src="/images/about-pollachi-groves.svg"
            alt="Coconut palm groves and Western Ghats horizon near Pollachi, Tamil Nadu"
            priority
            className="aspect-[16/8.2] rounded-[2rem] border border-forest/10 bg-obsidian shadow-editorial-lg"
          />
        </div>
      </section>

      {/* 2. Philosophy + Pillars on Ivory */}
      <section className="editorial-container py-20 lg:py-28">
        <div className="grid gap-14 lg:grid-cols-12 lg:items-start">
          <Reveal className="lg:col-span-5">
            <p className="eyebrow">
              {getLocalized(philosophy?.eyebrow, locale, 'Our Approach')}
            </p>
            <h2 className="mt-4 font-serif text-4xl font-light leading-[1.08] text-obsidian sm:text-5xl">
              {getLocalized(
                philosophy?.heading,
                locale,
                'Built for clear, dependable international trade.'
              )}
            </h2>
            <p className="mt-6 text-base leading-relaxed text-obsidian/70">
              {getLocalized(philosophy?.body, locale)}
            </p>
            <div className="mt-8 border-t border-forest/15 pt-6 text-sm text-obsidian/80 space-y-1.5">
              <p className="font-serif text-2xl font-medium text-obsidian">
                {settings.companyName}
              </p>
              <p>Brand: {settings.brandName}</p>
              <p>{settings.location}</p>
              <p>{settings.email}</p>
            </div>
          </Reveal>

          <div className="lg:col-span-7 grid gap-6 sm:grid-cols-2">
            {pillars.map((pillar, i) => {
              const Icon = pillar.icon;
              return (
                <Reveal key={pillar.title} delay={i * 0.08}>
                  <div className="flex h-full flex-col rounded-[1.5rem] border border-forest/10 bg-white p-7 shadow-sm transition-all duration-300 hover:border-gold/60 hover:shadow-editorial">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-obsidian text-gold">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-6 font-serif text-2xl font-medium text-obsidian">
                      {pillar.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-obsidian/65">
                      {pillar.body}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Dark Emerald Section with Animated Manufacturing/Process Timeline */}
      <section className="bg-obsidian py-28 text-ivory lg:py-36">
        <div className="editorial-container">
          <div className="grid gap-16 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <p className="eyebrow-light">
                <span className="h-[1px] w-8 bg-gold" />
                <span>Process Lifecycle</span>
              </p>
              <h2 className="mt-5 font-serif text-4xl font-light leading-[1.06] text-ivory sm:text-5xl">
                From whole coconut husk to export-ready format.
              </h2>
              <p className="mt-5 text-base leading-relaxed text-sage">
                An overview of the standard coconut coir processing and export workflow coordinated around each buyer&apos;s commercial requirements.
              </p>

              <div className="mt-10 overflow-hidden rounded-[1.5rem] border border-gold/20 aspect-[4/3]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/about-natural-texture.jpg"
                  alt="Macro natural coconut husk fibres"
                  className="h-full w-full object-cover"
                />
              </div>
            </Reveal>

            <div className="lg:col-span-7 lg:pl-6">
              <AboutTimeline />
            </div>
          </div>

          <div className="mt-24 border-t border-ivory/10 pt-20">
            <Reveal className="mb-10">
              <p className="eyebrow-light">
                <span className="h-[1px] w-8 bg-gold" />
                <span>Visual Archive</span>
              </p>
              <h2 className="mt-4 font-serif text-3xl font-light text-ivory sm:text-5xl">
                Textures, origin &amp; formats
              </h2>
            </Reveal>
            <AboutGalleryLightbox />
          </div>
        </div>
      </section>

      {/* 4. Regional Context Closing Band */}
      <section className="bg-emerald-deep py-24 text-ivory lg:py-28">
        <div className="editorial-container">
          <Reveal className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="eyebrow-light">
                <span className="h-[1px] w-8 bg-gold" />
                <span>{t('regionEyebrow')}</span>
              </p>
              <h2 className="mt-5 font-serif text-4xl font-light leading-[1.08] sm:text-5xl">
                {t('regionTitle')}
              </h2>
              <p className="mt-5 text-base leading-relaxed text-sage">
                {t('regionBody')}
              </p>
            </div>
            <MagneticButton>
              <Link href="/contact" className="btn-gold">
                <span>Discuss Your Requirements</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </MagneticButton>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
