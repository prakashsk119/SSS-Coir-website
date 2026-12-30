'use client';

import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export function AnimatedDivider({
  className,
  tone = 'dark',
}: {
  className?: string;
  tone?: 'dark' | 'light';
}) {
  return (
    <div
      aria-hidden="true"
      className={cn('editorial-container overflow-hidden', className)}
    >
      <motion.div
        initial={{ scaleX: 0, opacity: 0.3 }}
        whileInView={{ scaleX: 1, opacity: 1 }}
        viewport={{ once: false, amount: 0.6 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          'h-[1px] w-full origin-left',
          tone === 'dark'
            ? 'bg-gradient-to-r from-gold/70 via-ivory/20 to-transparent'
            : 'bg-gradient-to-r from-gold-600/60 via-forest/15 to-transparent'
        )}
      />
    </div>
  );
}
