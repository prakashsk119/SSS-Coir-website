'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const STAGES = [
  {
    index: '01',
    title: 'Raw Husk Selection',
    body: 'Whole mature coconut husks collected from the Pollachi region are sorted for natural fibre integrity and cleanliness prior to processing.',
  },
  {
    index: '02',
    title: 'Fibre & Pith Separation',
    body: 'Husks are processed into distinct raw fractions — golden-brown natural coir fibres and aerated coco peat pith — suited for varied industrial uses.',
  },
  {
    index: '03',
    title: 'Conditioning & Screening',
    body: 'Wash levels, EC targets, sieving grades, and drying parameters are aligned strictly to each commercial buyer’s order brief.',
  },
  {
    index: '04',
    title: 'Compression & Format Packing',
    body: 'Materials are pressed into blocks, slabs, bales, bulk bags, or spun into yarn and woven geotextiles according to agreed packing layouts.',
  },
  {
    index: '05',
    title: 'Documentation & Dispatch',
    body: 'Final export paperwork, container loading coordination, and shipment communication are managed directly from India to destination ports.',
  },
];

export function AboutTimeline() {
  const containerRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      if (lineRef.current) {
        gsap.fromTo(
          lineRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            transformOrigin: 'top center',
            ease: 'none',
            scrollTrigger: {
              trigger: containerRef.current,
              start: 'top 75%',
              end: 'bottom 65%',
              scrub: 0.6,
            },
          }
        );
      }

      gsap.fromTo(
        '.timeline-stage',
        { opacity: 0, y: 24 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.12,
          ease: 'power2.out',
          clearProps: 'opacity,transform',
          scrollTrigger: {
            trigger: containerRef.current,
            start: 'top 82%',
            once: true,
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="relative pl-10 md:pl-14">
      {/* Hairline base track */}
      <div className="absolute bottom-2 left-3 top-2 w-[1px] bg-ivory/15 md:left-4" />
      {/* Scroll-scrubbed champagne gold progress line */}
      <div
        ref={lineRef}
        className="absolute bottom-2 left-3 top-2 w-[1px] bg-gold md:left-4"
      />

      <div className="space-y-10">
        {STAGES.map((stage) => (
          <div
            key={stage.index}
            className="timeline-stage relative border-b border-ivory/10 pb-8 last:border-b-0 last:pb-0"
          >
            <span className="absolute -left-10 top-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-gold/60 bg-obsidian text-[10px] font-semibold text-gold md:-left-14 md:h-8 md:w-8">
              {stage.index}
            </span>
            <h3 className="font-serif text-2xl font-medium text-ivory sm:text-3xl">
              {stage.title}
            </h3>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-sage sm:text-base">
              {stage.body}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
