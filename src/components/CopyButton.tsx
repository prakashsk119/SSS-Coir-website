'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export function CopyButton({ value }: { value: string }) {
  const t = useTranslations('contact');
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wider transition-colors',
        copied
          ? 'border-leaf-500 bg-leaf-500 text-white'
          : 'border-forest/15 bg-white text-forest/70 hover:border-forest hover:text-forest'
      )}
    >
      {copied && <Check className="h-3 w-3" />}
      <span>{copied ? t('copied') : t('copy')}</span>
    </button>
  );
}

export function LocalizedTextHint() {
  const locale = useLocale();
  return <span className="sr-only">{locale}</span>;
}
