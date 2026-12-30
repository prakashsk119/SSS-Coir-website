'use client';

import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export function WordReveal({
  text,
  className,
  as = 'h2',
  once = false,
}: {
  text: string;
  className?: string;
  as?: 'h1' | 'h2' | 'h3';
  once?: boolean;
}) {
  const words = text.split(' ');
  const Tag = as;

  return (
    <Tag className={cn(className)}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="inline-block overflow-hidden pr-[0.22em] pb-[0.06em]"
        >
          <motion.span
            className="inline-block will-change-transform"
            initial={{ y: '105%', opacity: 0 }}
            whileInView={{ y: '0%', opacity: 1 }}
            viewport={{ once, amount: 0.3 }}
            transition={{
              duration: 0.72,
              delay: Math.min(idx * 0.045, 0.38),
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}
