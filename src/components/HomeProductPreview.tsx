'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { Link, useRouter } from '@/i18n/navigation';
import {
  getLocalized,
  type ProductCategory,
  type ProductItem,
} from '@/lib/types/cms';
import { WordReveal } from './WordReveal';
import { MagneticButton } from './MagneticButton';
import { cn } from '@/lib/utils';

gsap.registerPlugin(ScrollTrigger);

interface ShowroomProps {
  products: ProductItem[];
  categories: ProductCategory[];
  eyebrow: string;
  title: string;
  body: string;
}

export function HomeProductPreview({
  products,
  categories,
  eyebrow,
  title,
  body,
}: ShowroomProps) {
  const t = useTranslations('home');
  const locale = useLocale();
  const router = useRouter();

  const outerRef = useRef<HTMLElement>(null);
  const mobileTrackRef = useRef<HTMLDivElement>(null);
  const [activeFloat, setActiveFloat] = useState(0);
  const [isDesktop, setIsDesktop] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hoverTilt, setHoverTilt] = useState<{ idx: number; rx: number; ry: number } | null>(null);

  const count = products.length;
  const activeIndex = Math.min(
    count - 1,
    Math.max(0, Math.round(activeFloat))
  );
  const progressRatio = count > 1 ? activeFloat / (count - 1) : 1;

  const catMap = useMemo(() => {
    const m = new Map<string, string>();
    categories.forEach((c) => m.set(c.slug, getLocalized(c.name, locale)));
    return m;
  }, [categories, locale]);

  useEffect(() => {
    const checkEnv = () => {
      setIsDesktop(window.innerWidth >= 1024);
      setReducedMotion(
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );
    };
    checkEnv();
    window.addEventListener('resize', checkEnv);
    return () => window.removeEventListener('resize', checkEnv);
  }, []);

  useEffect(() => {
    if (!isDesktop || reducedMotion || count <= 1) return;
    const el = outerRef.current;
    if (!el) return;

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.55,
      onUpdate: (self) => {
        setActiveFloat(self.progress * (count - 1));
      },
    });

    return () => {
      trigger.kill();
    };
  }, [isDesktop, reducedMotion, count]);

  const handleMobileScroll = () => {
    const track = mobileTrackRef.current;
    if (!track || count <= 1) return;
    const maxScroll = Math.max(1, track.scrollWidth - track.clientWidth);
    const ratio = Math.min(1, Math.max(0, track.scrollLeft / maxScroll));
    setActiveFloat(ratio * (count - 1));
  };

  const jumpToCard = (idx: number) => {
    if (!isDesktop || reducedMotion || count <= 1) {
      const track = mobileTrackRef.current;
      const child = track?.children[idx] as HTMLElement | undefined;
      child?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      return;
    }
    const el = outerRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetY = top + (idx / (count - 1)) * scrollable;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  const formatNum = (n: number) => String(n).padStart(2, '0');
  const pinEnabled = isDesktop && !reducedMotion && count > 1;
  const stickyHeightVh = Math.max(220, 100 + Math.max(0, count - 1) * 72);

  return (
    <section
      ref={outerRef}
      style={pinEnabled ? { height: `${stickyHeightVh}vh` } : undefined}
      className="relative border-t border-ivory/10 bg-obsidian text-ivory"
    >
      {/* Subtle atmospheric emerald depth glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(16,46,35,0.52),transparent_60%)]" />

      <div
        className={cn(
          'w-full overflow-hidden',
          pinEnabled
            ? 'sticky top-0 flex h-[100svh] flex-col justify-between pb-10 pt-24'
            : 'py-24 lg:py-32'
        )}
      >
        {/* Pinned Header + Animated Gold Divider */}
        <div className="editorial-container relative z-20">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="eyebrow-light">
                <span className="h-[1px] w-8 bg-gold" />
                <span>{eyebrow}</span>
              </p>
              <WordReveal
                text={title}
                className="mt-3 font-serif text-3xl font-light leading-[1.06] tracking-[-0.015em] text-ivory sm:text-5xl lg:text-[3.35rem]"
              />
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-sage sm:text-[0.95rem]">
                {body}
              </p>
            </div>

            <MagneticButton>
              <Link href="/products" className="btn-outline-light whitespace-nowrap px-6 py-3">
                <span>Explore All Products</span>
                <ArrowUpRight className="h-4 w-4 text-gold" />
              </Link>
            </MagneticButton>
          </div>

          {/* Left-to-right champagne-gold hairline divider */}
          <motion.div
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 h-[1px] w-full origin-left bg-gradient-to-r from-gold/70 via-ivory/20 to-transparent"
          />
        </div>

        {/* DESKTOP: Pinned 3D Horizontal Perspective Track */}
        {pinEnabled ? (
          <div
            className="relative z-10 flex flex-1 items-center justify-center overflow-hidden"
            style={{ perspective: '1400px' }}
          >
            {products.map((product, idx) => {
              const offset = idx - activeFloat;
              const absOff = Math.abs(offset);
              const isFocused = idx === activeIndex;
              const translateX = offset * 430;
              const scale = Math.max(0.84, 1.03 - absOff * 0.1);
              const rotateY = Math.max(-14, Math.min(14, offset * -10));
              const opacity = Math.max(0.28, 1 - absOff * 0.32);

              const rx = hoverTilt?.idx === idx ? hoverTilt.rx : 0;
              const ry = hoverTilt?.idx === idx ? hoverTilt.ry : 0;

              return (
                <article
                  key={product.id}
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const px = (e.clientX - rect.left) / rect.width - 0.5;
                    const py = (e.clientY - rect.top) / rect.height - 0.5;
                    setHoverTilt({ idx, rx: -py * 5, ry: px * 5 });
                  }}
                  onMouseLeave={() => setHoverTilt(null)}
                  onClick={() =>
                    isFocused
                      ? router.push(`/products?category=${product.categorySlug}`)
                      : jumpToCard(idx)
                  }
                  style={{
                    transform: `translate3d(${translateX}px, 0, ${isFocused ? 24 : -absOff * 36}px) rotateY(${rotateY + ry}deg) rotateX(${rx}deg) scale(${scale})`,
                    opacity,
                    zIndex: Math.round(50 - absOff * 10),
                  }}
                  className={cn(
                    'group absolute flex w-[370px] cursor-pointer flex-col overflow-hidden rounded-[1.6rem] border bg-emerald-deep/90 transition-[border-color,box-shadow] duration-500 will-change-transform xl:w-[395px]',
                    isFocused
                      ? 'border-gold/80 shadow-luxury-dark'
                      : 'border-ivory/10 shadow-glass hover:border-gold/40'
                  )}
                >
                  {/* Independent Image Parallax Window */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-obsidian">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={product.imageUrl}
                      alt={getLocalized(product.name, locale)}
                      style={{
                        transform: `translate3d(${offset * -22}px, 0, 0) scale(${isFocused ? 1.07 : 1.02})`,
                      }}
                      className="h-full w-full object-cover transition-transform duration-700 ease-out will-change-transform"
                      loading="lazy"
                    />
                    <span className="absolute left-4 top-4 rounded-full border border-ivory/25 bg-obsidian/75 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold backdrop-blur-md">
                      {catMap.get(product.categorySlug)}
                    </span>
                    <span className="absolute right-4 top-4 font-mono text-[11px] font-semibold text-gold/90">
                      {formatNum(idx + 1)}
                    </span>
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col p-6">
                    <h3
                      className={cn(
                        'font-serif text-2xl font-medium leading-snug transition-colors duration-300',
                        isFocused
                          ? 'text-gold'
                          : 'text-ivory group-hover:text-gold'
                      )}
                    >
                      {getLocalized(product.name, locale)}
                    </h3>
                    <p className="mt-2.5 line-clamp-2 flex-1 text-sm leading-relaxed text-sage">
                      {getLocalized(product.shortSummary, locale)}
                    </p>

                    <div className="mt-5 flex items-center justify-between border-t border-ivory/10 pt-4">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
                        {t('viewDetails')}
                      </span>
                      <span
                        className={cn(
                          'flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-300',
                          isFocused
                            ? 'border-gold bg-gold text-obsidian'
                            : 'border-gold/30 text-gold group-hover:border-gold group-hover:bg-gold group-hover:text-obsidian'
                        )}
                      >
                        <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* MOBILE / TABLET / REDUCED-MOTION: Lightweight Touch Horizontal Snap Carousel */
          <div
            ref={mobileTrackRef}
            onScroll={handleMobileScroll}
            className="editorial-container mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4"
          >
            {products.map((product, idx) => (
              <article
                key={product.id}
                onClick={() =>
                  router.push(`/products?category=${product.categorySlug}`)
                }
                className="group flex w-[84vw] max-w-[340px] shrink-0 snap-center cursor-pointer flex-col overflow-hidden rounded-[1.5rem] border border-ivory/15 bg-emerald-deep/85 shadow-luxury-dark"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-obsidian">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.imageUrl}
                    alt={getLocalized(product.name, locale)}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <span className="absolute left-3.5 top-3.5 rounded-full border border-ivory/25 bg-obsidian/75 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-gold backdrop-blur-md">
                    {catMap.get(product.categorySlug)}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-serif text-2xl font-medium text-ivory">
                    {getLocalized(product.name, locale)}
                  </h3>
                  <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-sage">
                    {getLocalized(product.shortSummary, locale)}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-ivory/10 pt-3">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
                      {t('viewDetails')}
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-gold" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Dynamic Champagne-Gold Progress Bar & Product Counter */}
        <div className="editorial-container relative z-20 mt-4">
          <div className="flex items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-semibold tracking-widest text-gold">
                {formatNum(activeIndex + 1)} / {formatNum(count)}
              </span>
              <div className="hidden items-center gap-1.5 sm:flex">
                {products.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => jumpToCard(idx)}
                    aria-label={`Focus product ${idx + 1}: ${getLocalized(p.name, locale)}`}
                    className={cn(
                      'h-[3px] rounded-full transition-all duration-300',
                      idx === activeIndex
                        ? 'w-9 bg-gold'
                        : 'w-4 bg-ivory/20 hover:bg-gold/50'
                    )}
                  />
                ))}
              </div>
            </div>

            <div className="h-[2px] flex-1 max-w-[360px] overflow-hidden rounded-full bg-ivory/15">
              <div
                className="h-full origin-left bg-gold transition-transform duration-150 will-change-transform"
                style={{
                  transform: `scaleX(${Math.max(0.08, progressRatio)})`,
                }}
              />
            </div>

            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.24em] text-sage/80 md:inline">
              {pinEnabled ? 'Scroll to browse' : 'Swipe to browse'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
