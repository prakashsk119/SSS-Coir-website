'use client';

import { useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  CheckCircle2,
  Package,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { Link } from '@/i18n/navigation';
import {
  getLocalized,
  type ProductCategory,
  type ProductItem,
} from '@/lib/types/cms';
import { ProductCard } from './ProductCard';
import { cn } from '@/lib/utils';

export function ProductsCatalogClient({
  products,
  categories,
  initialCategory = 'all',
}: {
  products: ProductItem[];
  categories: ProductCategory[];
  initialCategory?: string;
}) {
  const t = useTranslations('products');
  const locale = useLocale();
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProduct, setActiveProduct] = useState<ProductItem | null>(null);

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.slug, getLocalized(c.name, locale)));
    return map;
  }, [categories, locale]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const catMatch =
        selectedCategory === 'all' || p.categorySlug === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return catMatch;
      const hay = [
        getLocalized(p.name, locale),
        getLocalized(p.shortSummary, locale),
        ...p.applications,
      ]
        .join(' ')
        .toLowerCase();
      return catMatch && hay.includes(q);
    });
  }, [products, selectedCategory, searchQuery, locale]);

  return (
    <div>
      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-5 rounded-3xl border border-forest/10 bg-ivory-50/90 p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={cn(
              'rounded-full px-4 py-2 text-xs font-semibold tracking-wide transition-all',
              selectedCategory === 'all'
                ? 'bg-forest text-ivory'
                : 'border border-forest/15 bg-white text-forest/75 hover:border-forest hover:text-forest'
            )}
          >
            {t('allCategories')}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={cn(
                'rounded-full px-4 py-2 text-xs font-semibold tracking-wide transition-all',
                selectedCategory === cat.slug
                  ? 'bg-forest text-ivory'
                  : 'border border-forest/15 bg-white text-forest/75 hover:border-forest hover:text-forest'
              )}
            >
              {getLocalized(cat.name, locale)}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-forest/45" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="field-input rounded-full pl-10 pr-4 py-2.5"
          />
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="mt-14 rounded-3xl border border-dashed border-forest/20 bg-ivory-50 py-20 text-center">
          <p className="font-serif text-xl text-forest/75">{t('emptyState')}</p>
        </div>
      ) : (
        <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product, idx) => (
            <ProductCard
              key={product.id}
              product={product}
              categoryName={categoryMap.get(product.categorySlug)}
              onSelect={setActiveProduct}
              index={idx}
            />
          ))}
        </div>
      )}

      {/* Product Detail Drawer */}
      <AnimatePresence>
        {activeProduct && (
          <div
            className="fixed inset-0 z-[80] flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label={getLocalized(activeProduct.name, locale)}
          >
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveProduct(null)}
              className="absolute inset-0 bg-forest-900/65 backdrop-blur-sm"
              aria-label="Close product details"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex h-full w-full max-w-2xl flex-col overflow-y-auto bg-ivory shadow-editorial-lg"
            >
              <div className="sticky top-0 z-20 flex items-center justify-between border-b border-forest/10 bg-ivory/95 px-6 py-4 backdrop-blur-md">
                <span className="eyebrow">
                  {categoryMap.get(activeProduct.categorySlug)}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveProduct(null)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-forest/15 bg-white text-forest transition-colors hover:bg-forest hover:text-ivory"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-6 sm:p-8 space-y-8">
                <div className="overflow-hidden rounded-2xl border border-forest/10 bg-ivory-200 aspect-[16/10]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeProduct.imageUrl}
                    alt={getLocalized(activeProduct.name, locale)}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div>
                  <h2 className="font-serif text-3xl font-medium text-forest sm:text-4xl">
                    {getLocalized(activeProduct.name, locale)}
                  </h2>
                  <p className="mt-4 text-base leading-relaxed text-forest/75">
                    {getLocalized(activeProduct.description, locale)}
                  </p>
                </div>

                {/* Specs Table */}
                {activeProduct.specifications.length > 0 && (
                  <div className="rounded-2xl border border-forest/10 bg-white p-6">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">
                      <Sparkles className="h-4 w-4" />
                      <span>{t('specsTitle')}</span>
                    </div>
                    <dl className="mt-4 divide-y divide-forest/10">
                      {activeProduct.specifications.map((spec) => (
                        <div
                          key={spec.label}
                          className="grid gap-1 py-3 sm:grid-cols-5 sm:gap-4"
                        >
                          <dt className="text-xs font-semibold uppercase tracking-wider text-forest/60 sm:col-span-2">
                            {spec.label}
                          </dt>
                          <dd className="text-sm font-medium text-forest sm:col-span-3">
                            {spec.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <p className="mt-4 rounded-xl bg-ivory p-3 text-xs text-forest/65">
                      {t('specDisclaimer')}
                    </p>
                  </div>
                )}

                {/* Packaging & Applications */}
                <div className="grid gap-6 sm:grid-cols-2">
                  {activeProduct.packagingOptions.length > 0 && (
                    <div className="rounded-2xl border border-forest/10 bg-ivory-50 p-5">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-forest">
                        <Package className="h-4 w-4 text-coconut" />
                        <span>{t('packagingTitle')}</span>
                      </div>
                      <ul className="mt-4 space-y-2.5 text-sm text-forest/80">
                        {activeProduct.packagingOptions.map((item) => (
                          <li key={item} className="flex items-start gap-2.5">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-leaf-500" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {activeProduct.applications.length > 0 && (
                    <div className="rounded-2xl border border-forest/10 bg-ivory-50 p-5">
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-forest">
                        {t('applicationsTitle')}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {activeProduct.applications.map((app) => (
                          <span
                            key={app}
                            className="rounded-full border border-forest/15 bg-white px-3 py-1.5 text-xs font-medium text-forest/80"
                          >
                            {app}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <Link
                    href={`/contact?product=${activeProduct.slug}`}
                    className="btn-primary w-full justify-center py-4 text-sm"
                  >
                    <span>{t('addToRfq')}</span>
                    <ArrowUpRight className="h-4 w-4 text-gold" />
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
