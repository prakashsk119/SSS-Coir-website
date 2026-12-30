'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Maximize2, X } from 'lucide-react';

const GALLERY_ITEMS = [
  {
    src: '/images/about-natural-texture.jpg',
    caption: 'Raw Golden Coconut Husk Fibres',
    sub: 'Macro natural material grain',
  },
  {
    src: '/images/real/coconut-peeling.jpg',
    caption: 'Partially Husked Mature Coconut',
    sub: 'Natural outer husk peeling to fibre',
  },
  {
    src: '/images/real/coir-fibre-raw.jpg',
    caption: 'Extracted Natural Coir Fibre',
    sub: 'Prepared for industrial & yarn use',
  },
  {
    src: '/images/about-pollachi-groves.svg',
    caption: 'Pollachi Coconut Belt Horizon',
    sub: 'Tamil Nadu, South India',
  },
];

export function AboutGalleryLightbox() {
  const [selected, setSelected] = useState<(typeof GALLERY_ITEMS)[number] | null>(
    null
  );

  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {GALLERY_ITEMS.map((item, idx) => (
          <motion.button
            key={item.caption}
            type="button"
            onClick={() => setSelected(item)}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{
              duration: 0.65,
              delay: idx * 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="group relative overflow-hidden rounded-[1.5rem] border border-ivory/15 bg-obsidian text-left aspect-[4/4.2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.src}
              alt={item.caption}
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-obsidian/85 via-obsidian/15 to-transparent" />
            <span className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-ivory/25 bg-obsidian/65 text-gold opacity-0 backdrop-blur-md transition-opacity duration-300 group-hover:opacity-100">
              <Maximize2 className="h-4 w-4" />
            </span>
            <div className="absolute inset-x-5 bottom-5">
              <p className="font-serif text-xl text-ivory">{item.caption}</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-gold">
                {item.sub}
              </p>
            </div>
          </motion.button>
        ))}
      </div>

      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-obsidian/90 p-6 backdrop-blur-lg"
            role="dialog"
            aria-modal="true"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full max-w-4xl overflow-hidden rounded-3xl border border-gold/25 bg-obsidian shadow-luxury-dark"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close lightbox"
                className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-ivory/25 bg-obsidian/70 text-ivory hover:border-gold hover:text-gold"
              >
                <X className="h-5 w-5" />
              </button>
              <div className="aspect-[16/10] w-full bg-obsidian">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selected.src}
                  alt={selected.caption}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="border-t border-ivory/10 px-6 py-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-serif text-2xl text-ivory">{selected.caption}</p>
                  <p className="text-xs uppercase tracking-[0.2em] text-gold">
                    {selected.sub}
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
