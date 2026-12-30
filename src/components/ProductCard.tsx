'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { getLocalized, type ProductItem } from '@/lib/types/cms';
import { cn } from '@/lib/utils';

export function ProductCard({
  product,
  categoryName,
  onSelect,
  index = 0,
  variant = 'light',
}: {
  product: ProductItem;
  categoryName?: string;
  onSelect?: (product: ProductItem) => void;
  index?: number;
  variant?: 'light' | 'dark';
}) {
  const t = useTranslations('home');
  const locale = useLocale();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const isDark = variant === 'dark';

  const handleMove = (e: React.MouseEvent<HTMLElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 3.5, ry: x * 3.5 });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{
        duration: 0.7,
        delay: Math.min(index * 0.08, 0.32),
        ease: [0.22, 1, 0.36, 1],
      }}
      onMouseMove={handleMove}
      onMouseLeave={resetTilt}
      style={{
        transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: 'transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      onClick={() => onSelect?.(product)}
      className={cn(
        'group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-[1.5rem] border transition-all duration-500',
        isDark
          ? 'border-ivory/10 bg-emerald-deep/70 hover:border-gold/50 hover:shadow-luxury-dark'
          : 'border-forest/10 bg-white shadow-sm hover:border-gold/60 hover:shadow-editorial-lg'
      )}
    >
      <div
        className={cn(
          'relative aspect-[4/3] w-full overflow-hidden',
          isDark ? 'bg-obsidian' : 'bg-ivory-200'
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.imageUrl}
          alt={getLocalized(product.name, locale)}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 group-hover:rotate-[0.6deg]"
          loading="lazy"
        />
        {categoryName && (
          <span className="absolute left-4 top-4 rounded-full border border-ivory/25 bg-obsidian/75 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold backdrop-blur-md">
            {categoryName}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6 lg:p-7">
        <h3
          className={cn(
            'font-serif text-2xl font-medium leading-snug transition-colors',
            isDark
              ? 'text-ivory group-hover:text-gold'
              : 'text-obsidian group-hover:text-coir'
          )}
        >
          {getLocalized(product.name, locale)}
        </h3>
        <p
          className={cn(
            'mt-3 line-clamp-3 flex-1 text-sm leading-relaxed',
            isDark ? 'text-sage' : 'text-obsidian/65'
          )}
        >
          {getLocalized(product.shortSummary, locale)}
        </p>

        <div
          className={cn(
            'mt-6 flex items-center justify-between border-t pt-4',
            isDark ? 'border-ivory/10' : 'border-forest/10'
          )}
        >
          <span
            className={cn(
              'text-[11px] font-semibold uppercase tracking-[0.2em]',
              isDark ? 'text-gold' : 'text-obsidian'
            )}
          >
            {t('viewDetails')}
          </span>
          <span
            className={cn(
              'flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-300',
              isDark
                ? 'border-gold/30 text-gold group-hover:border-gold group-hover:bg-gold group-hover:text-obsidian'
                : 'border-forest/15 text-obsidian group-hover:border-obsidian group-hover:bg-obsidian group-hover:text-gold'
            )}
          >
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </div>
    </motion.article>
  );
}
