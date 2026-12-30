'use client';

import { useEffect, useRef } from 'react';
import { useLocale } from 'next-intl';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { getLocalized, type ProductItem } from '@/lib/types/cms';

gsap.registerPlugin(ScrollTrigger);

export function HorizontalShowcase({ products }: { products: ProductItem[] }) {
  const locale = useLocale();
  const sectionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', () => {
      const distance = Math.max(0, track.scrollWidth - section.clientWidth + 40);
      if (distance <= 20) return;

      gsap.to(track, {
        x: -distance,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top 18%',
          end: () => `+=${Math.min(distance * 1.15, 1100)}`,
          pin: true,
          scrub: 0.75,
          invalidateOnRefresh: true,
        },
      });
    });

    return () => mm.revert();
  }, [products.length]);

  return (
    <div
      ref={sectionRef}
      className="relative overflow-hidden rounded-[2rem] border border-forest/10 bg-obsidian py-12 text-ivory lg:py-16"
    >
      <div className="px-7 pb-8 lg:px-12 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow-light">
            <span className="h-[1px] w-8 bg-gold" />
            <span>Curated Showroom</span>
          </p>
          <h2 className="mt-3 font-serif text-3xl font-light text-ivory sm:text-4xl">
            Scroll through core export formats
          </h2>
        </div>
        <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-gold/80">
          Vertical Scroll → Horizontal Gallery
        </span>
      </div>

      <div
        ref={trackRef}
        className="flex gap-6 overflow-x-auto px-7 pb-4 lg:overflow-visible lg:px-12 will-change-transform"
      >
        {products.map((product, idx) => (
          <div
            key={product.id}
            className="group relative flex w-[290px] shrink-0 flex-col overflow-hidden rounded-[1.5rem] border border-ivory/10 bg-emerald-deep/75 transition-colors duration-500 hover:border-gold/50 sm:w-[340px]"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-obsidian">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={product.imageUrl}
                alt={getLocalized(product.name, locale)}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                loading="lazy"
              />
              <span className="absolute right-4 top-4 font-serif text-lg text-gold/90">
                0{idx + 1}
              </span>
            </div>
            <div className="flex flex-1 flex-col p-6">
              <h3 className="font-serif text-2xl font-normal text-ivory group-hover:text-gold transition-colors">
                {getLocalized(product.name, locale)}
              </h3>
              <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-sage">
                {getLocalized(product.shortSummary, locale)}
              </p>
              <Link
                href={`/contact?product=${product.slug}`}
                className="mt-5 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold hover:text-ivory transition-colors"
              >
                <span>Inquire</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
