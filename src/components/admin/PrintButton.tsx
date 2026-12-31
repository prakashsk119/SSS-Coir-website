'use client';

import { Printer } from 'lucide-react';

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="print:hidden inline-flex items-center gap-2 rounded-full bg-obsidian px-5 py-2.5 text-xs font-semibold uppercase tracking-widest text-ivory hover:bg-forest"
    >
      <Printer className="h-4 w-4 text-gold" />
      <span>Print / Save as PDF</span>
    </button>
  );
}
