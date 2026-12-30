'use client';

import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { ArrowUpRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Reveal } from './Reveal';
import { MagneticButton } from './MagneticButton';
import { WordReveal } from './WordReveal';

const GlobalGlobeCanvas = dynamic(
  () => import('./three/GlobalGlobeCanvas').then((m) => m.GlobalGlobeCanvas),
  { ssr: false }
);

export function HomeOriginGlobeSection({
  companyName,
}: {
  companyName: string;
}) {
  const t = useTranslations('home');

  return (
    <section className="relative overflow-hidden border-t border-ivory/10 bg-obsidian py-28 text-ivory lg:py-36">
      <div className="absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/about-pollachi-groves.svg"
          alt="Pollachi Tamil Nadu coconut groves horizon"
          className="h-full w-full object-cover opacity-40 animate-ken-burns"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-obsidian via-obsidian/85 to-obsidian/70" />
      </div>

      <div className="editorial-container relative z-10">
        <div className="grid items-center gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Reveal>
              <p className="eyebrow-light">
                <span className="h-[1px] w-8 bg-gold" />
                <span>{t('originEyebrow')}</span>
              </p>
            </Reveal>
            <WordReveal
              text={t('originTitle')}
              className="mt-6 font-serif text-4xl font-light leading-[1.06] tracking-[-0.015em] sm:text-6xl"
            />
            <Reveal delay={0.12}>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-sage sm:text-lg">
                {t('originBody')}
              </p>
              <div className="mt-10">
                <MagneticButton>
                  <Link href="/about" className="btn-outline-light">
                    <span>About {companyName}</span>
                    <ArrowUpRight className="h-4 w-4 text-gold" />
                  </Link>
                </MagneticButton>
              </div>
            </Reveal>
          </div>

          <div className="flex flex-col items-center lg:col-span-5">
            <GlobalGlobeCanvas />
            <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-gold/85">
              Pollachi, Tamil Nadu · 10.66° N, 77.01° E
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
