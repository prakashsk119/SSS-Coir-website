'use client';

import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export function MaskedImageReveal({
  src,
  alt,
  className,
  imgClassName,
  delay = 0,
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  delay?: number;
  priority?: boolean;
}) {
  return (
    <motion.div
      initial={{ clipPath: 'inset(8% 0% 8% 0% round 1.5rem)', opacity: 0.15 }}
      whileInView={{ clipPath: 'inset(0% 0% 0% 0% round 1.5rem)', opacity: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.95, delay, ease: [0.22, 1, 0.36, 1] }}
      className={cn('relative overflow-hidden', className)}
    >
      <motion.img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        initial={{ scale: 1.09 }}
        whileInView={{ scale: 1.01 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 1.15, delay, ease: [0.22, 1, 0.36, 1] }}
        className={cn('h-full w-full object-cover', imgClassName)}
      />
    </motion.div>
  );
}
