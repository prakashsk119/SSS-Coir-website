'use client';

import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export function WordReveal({
  text,
  className,
  as = 'h2',
  once = true,
}: {
  text: string;
  className?: string;
  as?: 'h1' | 'h2' | 'h3';
  once?: boolean;
}) {
  const words = text.split(' ');
  const MotionTag = as === 'h1' ? motion.h1 : as === 'h3' ? motion.h3 : motion.h2;

  return (
    <MotionTag
      initial="hidden"
      whileInView="visible"
      viewport={{ once, amount: 0.15 }}
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: 0.055 },
        },
      }}
      className={cn(className)}
    >
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="inline-block overflow-hidden pr-[0.22em] pb-[0.06em]"
        >
          <motion.span
            className="inline-block will-change-transform"
            variants={{
              hidden: { y: '102%', opacity: 0 },
              visible: {
                y: '0%',
                opacity: 1,
                transition: {
                  duration: 0.68,
                  ease: [0.22, 1, 0.36, 1],
                },
              },
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </MotionTag>
  );
}
