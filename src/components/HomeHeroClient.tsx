'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { AnimatePresence, motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { getLocalized, type SiteSettings } from '@/lib/types/cms';
import { AmbientParticles } from './AmbientParticles';
import { MagneticButton } from './MagneticButton';
import { getStageIndex, JOURNEY_STAGES } from './three/coconutAssets';
import { cn } from '@/lib/utils';

gsap.registerPlugin(ScrollTrigger);

const CoconutJourneyScene = dynamic(
  () => import('./three/CoconutJourneyScene').then((m) => m.CoconutJourneyScene),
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
  const outerRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0);

  const [stageIdx, setStageIdx] = useState(0);
  const [progressPct, setProgressPct] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    if (mq.matches) return;

    const el = outerRef.current;
    if (!el) return;

    let lastStage = 0;
    let lastBucket = 0;

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.55,
      onUpdate: (self) => {
        const p = self.progress;
        progressRef.current = p;

        const nextStage = getStageIndex(p);
        if (nextStage !== lastStage) {
          lastStage = nextStage;
          setStageIdx(nextStage);
        }

        const bucket = Math.round(p * 100);
        if (Math.abs(bucket - lastBucket) >= 1) {
          lastBucket = bucket;
          setProgressPct(bucket);
        }
      },
    });

    return () => {
      trigger.kill();
    };
  }, []);

  const activeStage = JOURNEY_STAGES[stageIdx];
  const headingText =
    stageIdx === 0
      ? getLocalized(settings.heroHeadline, locale)
      : activeStage.heading;
  const bodyText =
    stageIdx === 0
      ? getLocalized(settings.heroSubheadline, locale)
      : activeStage.body;

  return (
    <section
      ref={outerRef}
      className={cn(
        'relative w-full bg-obsidian text-ivory',
        reducedMotion ? 'min-h-[100svh]' : 'h-[500vh]'
      )}
    >
      {/* Sticky full-screen persistent viewport — ONE canvas for all 6 stages */}
      <div className="sticky top-0 flex h-[100svh] w-full items-center overflow-hidden bg-obsidian">
        {/* Atmospheric emerald depth lighting */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_72%_48%,rgba(16,46,35,0.92),transparent_56%),radial-gradient(circle_at_12%_86%,rgba(128,85,54,0.16),transparent_48%)]" />
        <AmbientParticles />

        <div className="editorial-container relative z-10 flex h-full w-full flex-col justify-between pb-8 pt-24 lg:pb-10 lg:pt-24">
          {/* Strict 45% Left Text / 55% Right Persistent 3D Stage */}
          <div className="my-auto grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* LEFT 45% — Synchronized Stage Copy */}
            <div className="relative z-20 lg:col-span-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeStage.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                >
                  <p className="eyebrow-light">
                    <span className="h-[1px] w-8 bg-gold" />
                    <span>{activeStage.eyebrow}</span>
                  </p>

                  <h1 className="mt-5 font-serif font-light tracking-[-0.02em] text-ivory leading-[0.98] text-[clamp(2.8rem,5.2vw,5.25rem)]">
                    {headingText}
                  </h1>

                  <p className="mt-6 max-w-md text-sm leading-relaxed text-sage sm:text-base lg:text-[1.04rem]">
                    {bodyText}
                  </p>

                  {activeStage.showCtas && (
                    <div className="mt-8 flex flex-wrap items-center gap-3.5">
                      <MagneticButton>
                        <Link
                          href="/products"
                          className="btn-gold whitespace-nowrap px-6 py-3.5"
                        >
                          <span>{getLocalized(settings.heroPrimaryCta, locale)}</span>
                          <ArrowUpRight className="h-4 w-4" />
                        </Link>
                      </MagneticButton>
                      <MagneticButton>
                        <Link
                          href="/contact"
                          className="btn-outline-light whitespace-nowrap px-6 py-3.5"
                        >
                          <span>{getLocalized(settings.heroSecondaryCta, locale)}</span>
                        </Link>
                      </MagneticButton>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* RIGHT 55% — Single Persistent 3D Stage with Real Coconut Photos */}
            <div className="lg:col-span-7">
              <div className="relative h-[42svh] w-full sm:h-[52svh] lg:h-[72svh]">
                <CoconutJourneyScene progressRef={progressRef} />
              </div>
            </div>
          </div>

          {/* Bottom Journey Progress Bar & Scroll Cue */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ivory/10 pt-4">
            <a
              href="#story"
              className="group inline-flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.26em] text-sage transition-colors hover:text-gold"
            >
              <span className="relative flex h-7 w-4 items-start justify-center rounded-full border border-ivory/25 pt-1">
                <span className="h-1 w-1 rounded-full bg-gold animate-scroll-pulse" />
              </span>
              <span>{stageIdx === 5 ? 'Continue scrolling' : t('scroll')}</span>
              <ArrowDown className="h-3.5 w-3.5 transition-transform group-hover:translate-y-0.5" />
            </a>

            {/* 6-Stage Minimal Chapter Indicator */}
            <div className="flex items-center gap-4">
              <div className="hidden items-center gap-2 sm:flex">
                {JOURNEY_STAGES.map((s, idx) => (
                  <span
                    key={s.id}
                    className={cn(
                      'h-[2px] rounded-full transition-all duration-300',
                      idx === stageIdx
                        ? 'w-8 bg-gold'
                        : idx < stageIdx
                        ? 'w-4 bg-gold/50'
                        : 'w-4 bg-ivory/15'
                    )}
                  />
                ))}
              </div>
              <span className="font-mono text-[11px] tracking-widest text-gold">
                0{stageIdx + 1} / 06
              </span>
              <span className="hidden text-[10px] uppercase tracking-[0.2em] text-sage/80 md:inline">
                {progressPct}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
