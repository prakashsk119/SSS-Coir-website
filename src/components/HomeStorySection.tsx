'use client';

import { useEffect, useRef } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getLocalized, type PageSection } from '@/lib/types/cms';
import { MaskedImageReveal } from './MaskedImageReveal';

gsap.registerPlugin(ScrollTrigger);

export function HomeStorySection({ section }: { section?: PageSection }) {
  const t = useTranslations('home');
  const locale = useLocale();
  const containerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.story-card',
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.1,
          duration: 0.65,
          ease: 'power2.out',
          clearProps: 'opacity,transform',
          scrollTrigger: {
            trigger: '.story-cards-wrap',
            start: 'top 92%',
            once: true,
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const stages = [
    {
      index: '01',
      title: t('storyStage1'),
      body: t('storyStage1Desc'),
    },
    {
      index: '02',
      title: t('storyStage2'),
      body: t('storyStage2Desc'),
    },
    {
      index: '03',
      title: t('storyStage3'),
      body: t('storyStage3Desc'),
    },
  ];

  return (
    <section
      id="story"
      ref={containerRef}
      className="relative border-t border-ivory/10 bg-emerald-deep py-28 text-ivory lg:py-36"
    >
      <div className="editorial-container">
        <div className="grid items-center gap-16 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="eyebrow-light">
              <span className="h-[1px] w-8 bg-gold" />
              <span>{getLocalized(section?.eyebrow, locale, 'From Husk to Export Format')}</span>
            </p>
            <h2 className="mt-6 font-serif text-4xl font-light leading-[1.06] tracking-[-0.015em] text-ivory sm:text-6xl">
              {getLocalized(
                section?.heading,
                locale,
                'Every strand begins with the whole coconut.'
              )}
            </h2>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-sage">
              {getLocalized(section?.body, locale)}
            </p>

            <div className="story-cards-wrap mt-12 divide-y divide-ivory/10 border-t border-b border-ivory/10">
              {stages.map((stage) => (
                <div
                  key={stage.index}
                  className="story-card group flex gap-6 py-6 transition-colors duration-300"
                >
                  <span className="font-serif text-2xl font-light text-gold">
                    {stage.index}
                  </span>
                  <div>
                    <h3 className="font-serif text-2xl font-normal text-ivory transition-colors group-hover:text-gold">
                      {stage.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-sage">
                      {stage.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <MaskedImageReveal
              src="/images/about-natural-texture.jpg"
              alt="Ultra-detailed natural coconut husk fibre strands"
              className="aspect-[4/4.6] rounded-[1.75rem] border border-gold/20 bg-obsidian shadow-luxury-dark"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
