'use client';

import { cn } from '@/lib/utils';

/**
 * Clean non-competing button wrapper.
 * Transform, lift, scale, press-down, gold fill, and sheen animations are owned
 * strictly by GPU-accelerated CSS transitions in globals.css so multiple
 * animation libraries never fight over the same button transform.
 */
export function MagneticButton({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}) {
  return <div className={cn('inline-block', className)}>{children}</div>;
}
