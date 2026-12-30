'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { cn } from '@/lib/utils';

gsap.registerPlugin(ScrollTrigger);

interface HeroVisualStageProps {
  primarySrc: string;
  secondarySrc: string;
  primaryAlt: string;
  secondaryAlt: string;
  scrollTriggerRef: React.RefObject<HTMLElement | null>;
}

/**
 * Dedicated right-55% cinematic photography stage with smooth mouse-driven
 * 3D perspective parallax, scroll-linked camera depth drift, and architectural
 * framing — zero primitive spheres or thick wireframe tubes.
 *
 * When approved photorealistic GLB/GLTF models are supplied at
 * /public/models/hero-coir.glb, drop a <Canvas> + useGLTF renderer right here
 * to replace the photography frame without changing the page layout.
 */
export function HeroVisualStage({
  primarySrc,
  secondarySrc,
  primaryAlt,
  secondaryAlt,
  scrollTriggerRef,
}: HeroVisualStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const primaryImgRef = useRef<HTMLImageElement>(null);
  const insetRef = useRef<HTMLDivElement>(null);

  const [tilt, setTilt] = useState({ rx: 0, ry: 0, tx: 0, ty: 0 });

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const triggerEl = scrollTriggerRef.current;
    if (!triggerEl) return;

    const ctx = gsap.context(() => {
      if (primaryImgRef.current) {
        gsap.fromTo(
          primaryImgRef.current,
          { scale: 1.04, yPercent: 0 },
          {
            scale: 1.16,
            yPercent: -7,
            ease: 'none',
            scrollTrigger: {
              trigger: triggerEl,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.7,
            },
          }
        );
      }
      if (insetRef.current) {
        gsap.fromTo(
          insetRef.current,
          { y: 0 },
          {
            y: -48,
            ease: 'none',
            scrollTrigger: {
              trigger: triggerEl,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.85,
            },
          }
        );
      }
      if (frameRef.current) {
        gsap.to(frameRef.current, {
          y: 36,
          ease: 'none',
          scrollTrigger: {
            trigger: triggerEl,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.6,
          },
        });
      }
    }, stageRef);

    return () => ctx.revert();
  }, [scrollTriggerRef]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: -y * 4.5,
      ry: x * 5.5,
      tx: x * 12,
      ty: y * 10,
    });
  };

  const handleMouseLeave = () => setTilt({ rx: 0, ry: 0, tx: 0, ty: 0 });

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative flex h-full w-full items-center justify-center lg:justify-end"
    >
      {/* Subtle architectural champagne ring */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.2, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 top-1/2 hidden h-[86%] w-[88%] -translate-y-1/2 rounded-full border border-gold/10 lg:block"
      />

      {/* Primary Photography Frame (with perspective parallax) */}
      <div
        ref={frameRef}
        className="relative w-full max-w-[600px] lg:max-w-[660px]"
        style={{ perspective: '1400px' }}
      >
        <motion.div
          initial={{ clipPath: 'inset(12% 0% 0% 0% round 1.75rem)', opacity: 0 }}
          animate={{ clipPath: 'inset(0% 0% 0% 0% round 1.75rem)', opacity: 1 }}
          transition={{ duration: 1.15, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          style={{
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className={cn(
            'relative aspect-[4/3.6] max-h-[68vh] w-full overflow-hidden rounded-[1.75rem] border border-gold/20 bg-emerald-deep shadow-luxury-dark'
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={primaryImgRef}
            src={primarySrc}
            alt={primaryAlt}
            loading="eager"
            className="h-full w-full object-cover will-change-transform"
          />

          {/* Subtle emerald edge vignette — zero neon glow */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/80 via-obsidian/10 to-obsidian/20" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-obsidian/40 via-transparent to-transparent" />

          {/* Architectural Hairline Caption — right-aligned to stay clear of floating inset */}
          <div className="absolute inset-x-6 bottom-6 flex items-end justify-end border-t border-ivory/15 pt-3.5 text-right sm:pl-48">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-gold">
                Natural Coir Material · Pollachi, IN
              </p>
              <p className="mt-1 font-serif text-lg text-ivory sm:text-xl">
                Coconut Husk · Fibre · Pith
              </p>
            </div>
          </div>
        </motion.div>

        {/* Secondary Floating Depth Inset (clear of hero text & caption) */}
        <motion.div
          ref={insetRef}
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
          style={{
            transform: `translate3d(${tilt.tx * -0.7}px, ${tilt.ty * -0.7}px, 0)`,
            transition: 'transform 0.4s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="absolute -bottom-5 left-4 hidden w-44 overflow-hidden rounded-2xl border border-gold/25 bg-obsidian/90 p-1.5 shadow-luxury-dark backdrop-blur-xl sm:block lg:-left-10 lg:w-48"
        >
          <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-ivory-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={secondarySrc}
              alt={secondaryAlt}
              className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
            />
          </div>
          <div className="px-2 pb-1.5 pt-2.5">
            <p className="text-[9px] font-semibold uppercase tracking-[0.24em] text-gold">
              Export Format
            </p>
            <p className="mt-0.5 font-serif text-sm text-ivory">
              Compressed Coco Peat
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
