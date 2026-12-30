'use client';

import { useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, ArrowUpRight, CheckCircle2, Loader2 } from 'lucide-react';
import {
  INCOTERMS_OPTIONS,
  UNIT_OPTIONS,
  rfqSchema,
} from '@/lib/validation/rfq';
import { getLocalized, type ProductItem } from '@/lib/types/cms';
import { cn } from '@/lib/utils';

export function RfqFormClient({
  products,
  preselectedSlug,
}: {
  products: ProductItem[];
  preselectedSlug?: string;
}) {
  const t = useTranslations('contact');
  const locale = useLocale();

  const initialSelection = preselectedSlug
    ? products
        .filter((p) => p.slug === preselectedSlug)
        .map((p) => getLocalized(p.name, locale))
    : [];

  const [inquiryType, setInquiryType] = useState<'rfq' | 'distributor'>('rfq');
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [destinationPort, setDestinationPort] = useState('');
  const [selectedProducts, setSelectedProducts] = useState<string[]>(
    initialSelection.length > 0 ? initialSelection : []
  );
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<string>(UNIT_OPTIONS[1]);
  const [incoterms, setIncoterms] = useState<string>(INCOTERMS_OPTIONS[4]);
  const [packagingPreference, setPackagingPreference] = useState('');
  const [specificationNotes, setSpecificationNotes] = useState('');
  const [sampleRequested, setSampleRequested] = useState(false);
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // honeypot

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successRef, setSuccessRef] = useState<string | null>(null);

  const toggleProduct = (name: string) => {
    setSelectedProducts((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const completionPct = useMemo(() => {
    const required = [
      companyName.trim().length >= 2,
      contactName.trim().length >= 2,
      email.includes('@'),
      country.trim().length >= 2,
      selectedProducts.length > 0,
    ];
    return Math.round((required.filter(Boolean).length / required.length) * 100);
  }, [companyName, contactName, email, country, selectedProducts.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});

    const payload = {
      companyName,
      contactName,
      email,
      phone,
      country,
      destinationPort,
      productsOfInterest: selectedProducts,
      quantity,
      unit,
      incoterms,
      packagingPreference,
      specificationNotes,
      sampleRequested,
      message,
      locale,
      sourcePage: inquiryType === 'distributor' ? '/contact (distributor)' : '/contact',
      website,
    };

    const parsed = rfqSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] || 'form');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      });
      setFieldErrors(nextErrors);
      setErrorMsg('Please review the highlighted fields before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/rfq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        referenceCode?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Unable to submit inquiry right now.');
      }
      setSuccessRef(json.referenceCode || 'SSS-RFQ');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to submit inquiry right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (successRef) {
    return (
      <div className="rounded-3xl border border-leaf-500/30 bg-ivory-50 p-10 text-center shadow-editorial">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-forest text-gold">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h3 className="mt-6 font-serif text-3xl font-medium text-forest">
          {t('successTitle')}
        </h3>
        <p className="mx-auto mt-3 max-w-md text-sm text-forest/75">
          {t('successBody')}
        </p>
        <p className="mt-4 inline-flex rounded-full border border-gold/50 bg-gold/15 px-6 py-2 font-mono text-base font-semibold tracking-wider text-forest">
          {successRef}
        </p>
        <div className="mt-8">
          <button
            type="button"
            onClick={() => {
              setSuccessRef(null);
              setSelectedProducts([]);
              setQuantity('');
              setMessage('');
              setSpecificationNotes('');
            }}
            className="btn-outline-dark"
          >
            Send Another Inquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[1.75rem] border border-forest/10 bg-white p-8 shadow-editorial sm:p-12 space-y-7"
      noValidate
    >
      <div className="border-b border-forest/10 pb-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Commercial Inquiry</p>
            <h2 className="mt-2 font-serif text-3xl font-light text-obsidian sm:text-4xl">
              {inquiryType === 'rfq' ? t('formTitle') : 'Distributor Registration'}
            </h2>
          </div>

          {/* Animated RFQ / Distributor Tab Switcher */}
          <div className="inline-flex rounded-full border border-forest/15 bg-ivory-50 p-1">
            {(
              [
                { id: 'rfq', label: 'RFQ Quote' },
                { id: 'distributor', label: 'Distributor' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setInquiryType(tab.id)}
                className={cn(
                  'relative rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors',
                  inquiryType === tab.id ? 'text-obsidian' : 'text-obsidian/55 hover:text-obsidian'
                )}
              >
                {inquiryType === tab.id && (
                  <motion.span
                    layoutId="rfq-tab-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="absolute inset-0 rounded-full bg-gold"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Form Completion Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.2em] text-obsidian/55">
            <span>Required Details Completed</span>
            <span className="text-gold-600">{completionPct}%</span>
          </div>
          <div className="h-[2px] w-full overflow-hidden rounded-full bg-forest/10">
            <motion.div
              animate={{ width: `${completionPct}%` }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="h-full bg-gold-600"
            />
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.p
            key={inquiryType}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="text-xs text-obsidian/55"
          >
            {inquiryType === 'rfq'
              ? 'Fields marked with * are required so our team can respond accurately.'
              : 'Share your regional market details and product lines of interest to discuss distribution terms.'}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Honeypot */}
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      {errorMsg && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Company & Contact */}
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
            Company Name *
          </span>
          <input
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Your company or organisation"
            className="field-input mt-1.5"
          />
          {fieldErrors.companyName && (
            <span className="mt-1 block text-xs text-red-700">
              {fieldErrors.companyName}
            </span>
          )}
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
            Contact Person *
          </span>
          <input
            type="text"
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Full name"
            className="field-input mt-1.5"
          />
          {fieldErrors.contactName && (
            <span className="mt-1 block text-xs text-red-700">
              {fieldErrors.contactName}
            </span>
          )}
        </label>
      </div>

      {/* Email & Phone */}
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
            Business Email *
          </span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
            className="field-input mt-1.5"
          />
          {fieldErrors.email && (
            <span className="mt-1 block text-xs text-red-700">
              {fieldErrors.email}
            </span>
          )}
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
            Phone / WhatsApp
          </span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+Country code and number"
            className="field-input mt-1.5"
          />
        </label>
      </div>

      {/* Country & Port */}
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
            Destination Country *
          </span>
          <input
            type="text"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            placeholder="e.g. Netherlands, Germany, UAE"
            className="field-input mt-1.5"
          />
          {fieldErrors.country && (
            <span className="mt-1 block text-xs text-red-700">
              {fieldErrors.country}
            </span>
          )}
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
            Destination Port (Optional)
          </span>
          <input
            type="text"
            value={destinationPort}
            onChange={(e) => setDestinationPort(e.target.value)}
            placeholder="e.g. Rotterdam, Hamburg, Jebel Ali"
            className="field-input mt-1.5"
          />
        </label>
      </div>

      {/* Product Selector Chips */}
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
          Products of Interest *
        </span>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {products.map((product) => {
            const label = getLocalized(product.name, locale);
            const active = selectedProducts.includes(label);
            return (
              <button
                key={product.id}
                type="button"
                onClick={() => toggleProduct(label)}
                className={cn(
                  'rounded-full border px-3.5 py-2 text-xs font-medium transition-all',
                  active
                    ? 'border-forest bg-forest text-ivory'
                    : 'border-forest/15 bg-ivory-50 text-forest/80 hover:border-forest'
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
        {fieldErrors.productsOfInterest && (
          <span className="mt-1.5 block text-xs text-red-700">
            {fieldErrors.productsOfInterest}
          </span>
        )}
      </div>

      {/* Quantity, Unit, Incoterms */}
      <div className="grid gap-5 sm:grid-cols-3">
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
            Target Quantity
          </span>
          <input
            type="text"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="e.g. 1 or 25"
            className="field-input mt-1.5"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
            Unit
          </span>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="field-input mt-1.5"
          >
            {UNIT_OPTIONS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
            Incoterms
          </span>
          <select
            value={incoterms}
            onChange={(e) => setIncoterms(e.target.value)}
            className="field-input mt-1.5"
          >
            {INCOTERMS_OPTIONS.map((term) => (
              <option key={term} value={term}>
                {term}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Packaging & Specs */}
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
            Packaging Preference
          </span>
          <input
            type="text"
            value={packagingPreference}
            onChange={(e) => setPackagingPreference(e.target.value)}
            placeholder="Palletised, floor-loaded, bulk bags, etc."
            className="field-input mt-1.5"
          />
        </label>
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
            EC / Moisture / Grade Notes
          </span>
          <input
            type="text"
            value={specificationNotes}
            onChange={(e) => setSpecificationNotes(e.target.value)}
            placeholder="Optional specification notes"
            className="field-input mt-1.5"
          />
        </label>
      </div>

      {/* Sample Toggle */}
      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-forest/10 bg-ivory-50 px-4 py-3">
        <input
          type="checkbox"
          checked={sampleRequested}
          onChange={(e) => setSampleRequested(e.target.checked)}
          className="h-4 w-4 rounded border-forest/30 accent-forest"
        />
        <span className="text-sm text-forest">
          I would like to discuss product samples before placing a commercial order.
        </span>
      </label>

      {/* Message */}
      <label className="block">
        <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
          Additional Message
        </span>
        <textarea
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Share delivery timeline, end-use application, labelling preferences, or questions..."
          className="field-input mt-1.5 resize-none"
        />
      </label>

      <button
        type="submit"
        disabled={submitting}
        className="btn-gold w-full justify-center py-4 text-xs disabled:opacity-60"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{t('submitting')}</span>
          </>
        ) : (
          <>
            <span>{t('submit')}</span>
            <ArrowUpRight className="h-4 w-4 text-gold" />
          </>
        )}
      </button>
    </form>
  );
}
