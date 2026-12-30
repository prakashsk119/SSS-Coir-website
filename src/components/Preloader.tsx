'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BrandMark } from './BrandMark';

const SESSION_KEY = 'sss_coir_preloader_v2';

export function Preloader() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (sessionStorage.getItem(SESSION_KEY)) return;
      setVisible(true);
      const timer = window.setTimeout(() => {
        setVisible(false);
        sessionStorage.setItem(SESSION_KEY, '1');
      }, 1500);
      return () => window.clearTimeout(timer);
    } catch {
      return undefined;
    }
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="sss-preloader"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
          }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-obsidian text-ivory"
          aria-live="polite"
          aria-label="Loading SSS Coir"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center gap-7"
          >
            <div className="relative flex h-24 w-24 items-center justify-center">
              <motion.div
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 16, ease: 'linear', repeat: Infinity }}
                className="absolute inset-0 rounded-full border border-gold/20 border-t-gold"
              />
              <BrandMark className="relative h-12 w-12 text-ivory" accentColor="#D4B478" />
            </div>

            <div className="text-center">
              <motion.p
                initial={{ y: 12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.16, duration: 0.6 }}
                className="font-serif text-4xl font-light tracking-[0.06em] text-ivory"
              >
                SSS Coir
              </motion.p>
              <motion.p
                initial={{ y: 8, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3, duration: 0.6 }}
                className="mt-2 text-[10px] font-medium uppercase tracking-[0.34em] text-gold"
              >
                SSS &amp; COMPANY · Pollachi
              </motion.p>
            </div>

            <div className="h-[1px] w-44 overflow-hidden bg-ivory/15">
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '0%' }}
                transition={{ duration: 1.3, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full bg-gold"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
