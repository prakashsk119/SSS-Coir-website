'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Box, Calculator, Scale } from 'lucide-react';

export function VolumePlanner() {
  const t = useTranslations('products');
  const [lengthCm, setLengthCm] = useState(30);
  const [widthCm, setWidthCm] = useState(30);
  const [heightCm, setHeightCm] = useState(12);
  const [unitWeightKg, setUnitWeightKg] = useState(5);
  const [quantity, setQuantity] = useState(1000);

  const safe = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);
  const unitCbm = (safe(lengthCm) * safe(widthCm) * safe(heightCm)) / 1_000_000;
  const totalCbm = unitCbm * safe(quantity);
  const totalKg = safe(unitWeightKg) * safe(quantity);
  const totalMt = totalKg / 1000;

  return (
    <div className="rounded-[2rem] border border-gold/25 bg-obsidian p-8 text-ivory shadow-luxury-dark lg:p-14">
      <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <p className="eyebrow-light">
            <Calculator className="h-3.5 w-3.5" />
            <span>{t('plannerEyebrow')}</span>
          </p>
          <h2 className="mt-4 font-serif text-3xl font-medium text-ivory sm:text-4xl">
            {t('plannerTitle')}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-ivory/70">
            {t('plannerSubtitle')}
          </p>
          <p className="mt-4 text-xs text-gold/85">
            Note: Outputs are purely mathematical estimates from the numbers you enter. Final container loading plans are confirmed per quotation.
          </p>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            {[
              { label: 'Length (cm)', value: lengthCm, set: setLengthCm },
              { label: 'Width (cm)', value: widthCm, set: setWidthCm },
              { label: 'Height (cm)', value: heightCm, set: setHeightCm },
              { label: 'Unit Weight (kg)', value: unitWeightKg, set: setUnitWeightKg },
              { label: 'Units', value: quantity, set: setQuantity },
            ].map((field) => (
              <label key={field.label} className="block">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-gold/90">
                  {field.label}
                </span>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={field.value}
                  onChange={(e) => field.set(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-ivory/20 bg-forest-800/80 px-3 py-2.5 text-sm font-medium text-ivory focus:border-gold focus:outline-none"
                />
              </label>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-ivory/15 bg-forest-800/60 p-5">
              <div className="flex items-center gap-2 text-xs text-gold">
                <Box className="h-4 w-4" />
                <span>Total Volume</span>
              </div>
              <p className="mt-2 font-serif text-3xl text-ivory">
                {totalCbm.toFixed(2)} <span className="text-base text-ivory/65">m³</span>
              </p>
            </div>
            <div className="rounded-2xl border border-ivory/15 bg-forest-800/60 p-5">
              <div className="flex items-center gap-2 text-xs text-gold">
                <Scale className="h-4 w-4" />
                <span>Gross Product Mass</span>
              </div>
              <p className="mt-2 font-serif text-3xl text-ivory">
                {totalMt.toFixed(2)} <span className="text-base text-ivory/65">MT</span>
              </p>
            </div>
            <div className="rounded-2xl border border-ivory/15 bg-forest-800/60 p-5">
              <p className="text-xs text-gold">Per-Unit Volume</p>
              <p className="mt-2 font-serif text-3xl text-ivory">
                {unitCbm.toFixed(4)} <span className="text-base text-ivory/65">m³</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
