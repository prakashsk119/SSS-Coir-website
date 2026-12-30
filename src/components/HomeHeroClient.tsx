'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowUpRight, Box, ImageIcon } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { getLocalized, type SiteSettings } from '@/lib/types/cms';
import { AmbientParticles } from './AmbientParticles';
import { MagneticButton } from './MagneticButton';
import { cn } from '@/lib/utils';

gsap.registerPlugin(ScrollTrigger);

const HeroCoirScene = dynamic(
  () => import('./three/HeroCoirScene').then((m) => m.HeroCoirScene),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center">
        <div className="h-44 w-44 rounded-full border border-gold/20 bg-emerald-deep/40 animate-pulse" />
      </div>
    ),
  }
);

export function HomeHeroClient({ settings }: { settings: SiteSettings }) {
  const t = useTranslations('hero');
  const locale = useLocale();
  const wrapperRef = useRef<HTMLElement>(null);
  const scrollProgress = useRef(0);
  const [viewMode, setViewMode] = useState<'3d' | 'macro'>('3d');

  const headline = getLocalized(settings.heroHeadline, locale);
  const words = headline.split(' ');

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom top',
      scrub: 0.65,
      onUpdate: (self) => {
        scrollProgress.current = self.progress;
      },
    });

    return () => {
      trigger.kill();
    };
  }, []);

  return (
    <section
      ref={wrapperRef}
      className="relative flex min-h-[100svh] w-full items-center overflow-hidden bg-obsidian text-ivory"
    >
      {/* Subtle radial emerald atmosphere */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_76%_44%,rgba(16,46,35,0.9),transparent_58%),radial-gradient(circle_at_12%_86%,rgba(128,85,54,0.16),transparent_48%)]" />
      <AmbientParticles />

      {/* Strict 45% Left Text / 55% Right Interactive 3D Stage */}
      <div className="editorial-container relative z-10 w-full pb-6 pt-20 lg:pb-8 lg:pt-24">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
          {/* LEFT 45% */}
          <div className="lg:col-span-5">
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="eyebrow-light"
            >
              <span className="h-[1px] w-8 bg-gold" />
              <span>{t('eyebrow')}</span>
            </motion.p>

            <h1 className="mt-5 font-serif font-light tracking-[-0.02em] text-ivory leading-[0.98] text-[clamp(3rem,5.2vw,5.2rem)]">
              {words.map((word, idx) => (
                <span
                  key={`${word}-${idx}`}
                  className="inline-block overflow-hidden pr-[0.22em] pb-[0.06em]"
                >
                  <motion.span
                    className="inline-block"
                    initial={{ y: '108%', opacity: 0 }}
                    animate={{ y: '0%', opacity: 1 }}
                    transition={{
                      duration: 0.85,
                      delay: 0.16 + idx * 0.055,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 max-w-md text-base leading-relaxed text-sage sm:text-[1.02rem]"
            >
              {getLocalized(settings.heroSubheadline, locale)}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.56, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <MagneticButton>
                <Link href="/products" className="btn-gold whitespace-nowrap px-6 py-3.5">
                  <span>{getLocalized(settings.heroPrimaryCta, locale)}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </MagneticButton>
              <MagneticButton>
                <Link href="/contact" className="btn-outline-light whitespace-nowrap px-6 py-3.5">
                  <span>{getLocalized(settings.heroSecondaryCta, locale)}</span>
                </Link>
              </MagneticButton>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.9, delay: 0.82 }}
              className="mt-8 hidden lg:block"
            >
              <a
                href="#story"
                className="group inline-flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-sage transition-colors hover:text-gold"
              >
                <span className="relative flex h-8 w-5 items-start justify-center rounded-full border border-ivory/25 pt-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-gold animate-scroll-pulse" />
                </span>
                <span>{t('scroll')}</span>
                <ArrowDown className="h-3.5 w-3.5 transition-transform group-hover:translate-y-0.5" />
              </a>
            </motion.div>
          </div>

          {/* RIGHT 55% — Preserved Interactive 3D Stage (zero overlap) */}
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.0, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative aspect-[4/3.6] max-h-[68vh] w-full overflow-hidden rounded-[1.75rem] border border-gold/20 bg-[radial-gradient(circle_at_50%_40%,rgba(16,46,35,0.95),rgba(7,26,20,0.98))] shadow-luxury-dark"
            >
              {viewMode === '3d' ? (
                <HeroCoirScene scrollProgress={scrollProgress} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src="/images/about-natural-texture.jpg"
                  alt="Macro natural coconut coir husk fibre texture"
                  className="h-full w-full object-cover animate-ken-burns"
                />
              )}

              {/* Subtle Toggle Pill: Interactive 3D / Macro Texture */}
              <div className="absolute right-4 top-4 z-20 inline-flex items-center gap-1 rounded-full border border-ivory/15 bg-obsidian/70 p-1 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => setViewMode('3d')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors',
                    viewMode === '3d'
                      ? 'bg-gold text-obsidian'
                      : 'text-sage hover:text-ivory'
                  )}
                >
                  <Box className="h-3 w-3" />
                  <span>3D Model</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('macro')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors',
                    viewMode === 'macro'
                      ? 'bg-gold text-obsidian'
                      : 'text-sage hover:text-ivory'
                  )}
                >
                  <ImageIcon className="h-3 w-3" />
                  <span>Texture</span>
                </button>
              </div>

              {/* Minimal Bottom Hint */}
              <div className="pointer-events-none absolute inset-x-6 bottom-5 flex items-center justify-between gap-4 border-t border-ivory/10 pt-3">
                <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-gold">
                  {viewMode === '3d'
                    ? 'Coconut · Husk · Fibre · Coco Peat'
                    : 'Natural Coir Fibre · Pollachi, IN'}
                </span>
                <span className="hidden text-[10px] uppercase tracking-[0.2em] text-sage sm:inline">
                  {viewMode === '3d' ? t('sceneHint') : 'Macro Studio View'}
                </span>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
