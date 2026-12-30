import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { getProductCategories, getProducts } from '@/lib/cms/queries';
import { ProductsCatalogClient } from '@/components/ProductsCatalogClient';
import { HorizontalShowcase } from '@/components/HorizontalShowcase';
import { AnimatedDivider } from '@/components/AnimatedDivider';
import { VolumePlanner } from '@/components/VolumePlanner';
import { Reveal } from '@/components/Reveal';

export const metadata: Metadata = {
  title: 'Products',
  description:
    'Explore coconut coir product families from SSS & COMPANY (SSS Coir): compressed coco peat blocks, grow bags, coir fibre bales, husk chips, yarn, rope, and geotextiles.',
};

export default async function ProductsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);

  const [t, categories, products] = await Promise.all([
    getTranslations('products'),
    getProductCategories(),
    getProducts(),
  ]);

  const validCategory =
    sp.category && categories.some((c) => c.slug === sp.category)
      ? sp.category
      : 'all';

  return (
    <div className="bg-ivory text-obsidian pt-36 pb-28 lg:pt-44 lg:pb-36">
      <div className="editorial-container">
        <Reveal className="max-w-3xl">
          <p className="eyebrow">
            <span className="h-[1px] w-8 bg-gold-600" />
            <span>{t('eyebrow')}</span>
          </p>
          <h1 className="mt-6 font-serif text-5xl font-light leading-[1.02] tracking-[-0.02em] text-obsidian sm:text-7xl">
            {t('title')}
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-obsidian/70 sm:text-lg">
            {t('subtitle')}
          </p>
        </Reveal>

        <div className="mt-16">
          <ProductsCatalogClient
            products={products}
            categories={categories}
            initialCategory={validCategory}
          />
        </div>

        <div className="mt-20">
          <HorizontalShowcase products={products} />
        </div>

        <AnimatedDivider tone="light" className="my-16 px-0" />

        <div className="mt-8">
          <VolumePlanner />
        </div>
      </div>
    </div>
  );
}
