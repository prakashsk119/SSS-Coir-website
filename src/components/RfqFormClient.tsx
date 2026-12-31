'use client';

import { useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  Paperclip,
  Trash2,
} from 'lucide-react';
import {
  INCOTERMS_OPTIONS,
  UNIT_OPTIONS,
  distributorSchema,
  rfqSchema,
} from '@/lib/validation/rfq';
import {
  getLocalized,
  type AttachmentMeta,
  type ProductItem,
} from '@/lib/types/cms';
import { cn } from '@/lib/utils';

function makeIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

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

  const idempotencyRef = useRef<string>(makeIdempotencyKey());

  const [inquiryType, setInquiryType] = useState<'rfq' | 'distributor'>('rfq');
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [destinationPort, setDestinationPort] = useState('');
  const [regionTerritory, setRegionTerritory] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [annualVolumeEstimate, setAnnualVolumeEstimate] = useState('');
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
  const [attachments, setAttachments] = useState<AttachmentMeta[]>([]);
  const [uploading, setUploading] = useState(false);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [website, setWebsite] = useState(''); // honeypot

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successRef, setSuccessRef] = useState<string | null>(null);
  const [successType, setSuccessType] = useState<'rfq' | 'distributor'>('rfq');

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
      privacyConsent,
    ];
    return Math.round((required.filter(Boolean).length / required.length) * 100);
  }, [companyName, contactName, email, country, selectedProducts.length, privacyConsent]);

  const handleFileUpload = async (file: File) => {
    setErrorMsg(null);
    if (attachments.length >= 5) {
      setErrorMsg('You can attach up to 5 files per enquiry.');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/attachments', { method: 'POST', body: fd });
      const json = (await res.json()) as {
        ok?: boolean;
        attachment?: AttachmentMeta;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.attachment) {
        throw new Error(json.error || 'Attachment upload failed.');
      }
      setAttachments((prev) => [...prev, json.attachment!]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to upload attachment.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setFieldErrors({});

    const isDist = inquiryType === 'distributor';
    const rawPayload = isDist
      ? {
          companyName,
          contactName,
          email,
          phone,
          country,
          destinationPort,
          regionTerritory,
          businessType,
          annualVolumeEstimate,
          productsOfInterest: selectedProducts,
          packagingPreference,
          specificationNotes,
          message,
          documents: attachments,
          privacyConsent,
          locale,
          idempotencyKey: idempotencyRef.current,
          website,
        }
      : {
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
          attachments,
          privacyConsent,
          locale,
          sourcePage: '/contact',
          idempotencyKey: idempotencyRef.current,
          website,
        };

    const parsed = isDist
      ? distributorSchema.safeParse(rawPayload)
      : rfqSchema.safeParse(rawPayload);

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
      const res = await fetch(isDist ? '/api/distributors' : '/api/rfq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        referenceCode?: string;
        error?: string;
      };
      // Strict: NEVER show success unless server confirms DB storage succeeded
      if (!res.ok || !json.ok || !json.referenceCode) {
        throw new Error(
          json.error ||
            'Unable to save your enquiry right now. Please email info@ssscoir.com.'
        );
      }
      setSuccessType(inquiryType);
      setSuccessRef(json.referenceCode);
      idempotencyRef.current = makeIdempotencyKey();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to submit enquiry right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (successRef) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-3xl border border-gold/40 bg-ivory-50 p-10 text-center shadow-editorial"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-obsidian text-gold">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h3 className="mt-6 font-serif text-3xl font-medium text-obsidian">
          {successType === 'distributor'
            ? 'Distributor registration saved.'
            : t('successTitle')}
        </h3>
        <p className="mx-auto mt-3 max-w-md text-sm text-obsidian/70">
          {t('successBody')}
        </p>
        <p className="mt-4 inline-flex rounded-full border border-gold/60 bg-gold/15 px-6 py-2 font-mono text-base font-semibold tracking-wider text-obsidian">
          {successRef}
        </p>
        <p className="mt-4 text-xs text-obsidian/60">
          Please keep this reference number for correspondence with SSS &amp; COMPANY.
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
              setAttachments([]);
              setPrivacyConsent(false);
            }}
            className="btn-outline-dark"
          >
            <span>Send Another Enquiry</span>
          </button>
        </div>
      </motion.div>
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

      {/* Extra distributor fields shown only when Distributor tab is active */}
      {inquiryType === 'distributor' && (
        <div className="grid gap-5 sm:grid-cols-3">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
              Region / Territory
            </span>
            <input
              type="text"
              value={regionTerritory}
              onChange={(e) => setRegionTerritory(e.target.value)}
              placeholder="Market region"
              className="field-input mt-1.5"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
              Business Type
            </span>
            <input
              type="text"
              value={businessType}
              onChange={(e) => setBusinessType(e.target.value)}
              placeholder="Importer, wholesaler..."
              className="field-input mt-1.5"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
              Annual Volume Est.
            </span>
            <input
              type="text"
              value={annualVolumeEstimate}
              onChange={(e) => setAnnualVolumeEstimate(e.target.value)}
              placeholder="Optional estimate"
              className="field-input mt-1.5"
            />
          </label>
        </div>
      )}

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
                  'rounded-full border px-3.5 py-2 text-xs font-medium transition-colors duration-200',
                  active
                    ? 'border-obsidian bg-obsidian text-ivory'
                    : 'border-forest/15 bg-ivory-50 text-obsidian/80 hover:border-obsidian'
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

      {/* Quantity, Unit, Incoterms (RFQ mode) */}
      {inquiryType === 'rfq' && (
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
      )}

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

      {/* Secure File Attachments */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
            Attachments (Optional · PDF, JPG, PNG, DOCX · max 10 MB)
          </span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-forest/20 bg-ivory-50 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-obsidian hover:border-gold-600">
            <Paperclip className="h-3.5 w-3.5" />
            <span>{uploading ? 'Uploading...' : 'Attach File'}</span>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp,.docx"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload(file);
                e.target.value = '';
              }}
            />
          </label>
        </div>
        {attachments.length > 0 && (
          <ul className="space-y-1.5">
            {attachments.map((att) => (
              <li
                key={att.path}
                className="flex items-center justify-between rounded-xl border border-forest/10 bg-ivory-50 px-3.5 py-2 text-xs text-obsidian"
              >
                <span className="truncate">{att.name}</span>
                <button
                  type="button"
                  onClick={() =>
                    setAttachments((prev) => prev.filter((a) => a.path !== att.path))
                  }
                  className="ml-3 text-red-700 hover:opacity-80"
                  aria-label="Remove attachment"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Sample Toggle (RFQ only) */}
      {inquiryType === 'rfq' && (
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-forest/10 bg-ivory-50 px-4 py-3">
          <input
            type="checkbox"
            checked={sampleRequested}
            onChange={(e) => setSampleRequested(e.target.checked)}
            className="h-4 w-4 rounded border-forest/30 accent-obsidian"
          />
          <span className="text-sm text-obsidian">
            I would like to discuss product samples before placing a commercial order.
          </span>
        </label>
      )}

      {/* Message */}
      <label className="block">
        <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
          Additional Requirements
        </span>
        <textarea
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Share delivery timeline, end-use application, labelling preferences, or questions..."
          className="field-input mt-1.5 resize-none"
        />
      </label>

      {/* Privacy Consent */}
      <div>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-forest/10 bg-ivory-50 px-4 py-3">
          <input
            type="checkbox"
            checked={privacyConsent}
            onChange={(e) => setPrivacyConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-forest/30 accent-obsidian"
          />
          <span className="text-xs leading-relaxed text-obsidian/75">
            I consent to SSS &amp; COMPANY storing and reviewing this information to respond to my commercial enquiry in accordance with the{' '}
            <a href="/privacy" className="font-semibold text-obsidian underline underline-offset-2">
              Privacy Policy
            </a>
            . *
          </span>
        </label>
        {fieldErrors.privacyConsent && (
          <span className="mt-1 block text-xs text-red-700">
            {fieldErrors.privacyConsent}
          </span>
        )}
      </div>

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
            <span>
              {inquiryType === 'distributor'
                ? 'Submit Distributor Registration'
                : t('submit')}
            </span>
            <ArrowUpRight className="h-4 w-4" />
          </>
        )}
      </button>
    </form>
  );
}
