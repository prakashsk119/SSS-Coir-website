'use client';

import { useMemo } from 'react';
import { useLocale } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import {
  getLocalized,
  type ProductCategory,
  type ProductItem,
} from '@/lib/types/cms';
import { ProductCard } from './ProductCard';

export function HomeProductPreview({
  products,
  categories,
}: {
  products: ProductItem[];
  categories: ProductCategory[];
}) {
  const locale = useLocale();
  const router = useRouter();

  const catMap = useMemo(() => {
    const m = new Map<string, string>();
    categories.forEach((c) => m.set(c.slug, getLocalized(c.name, locale)));
    return m;
  }, [categories, locale]);

  return (
    <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
      {products.slice(0, 4).map((product, idx) => (
        <ProductCard
          key={product.id}
          product={product}
          categoryName={catMap.get(product.categorySlug)}
          index={idx}
          variant="dark"
          onSelect={(p) => router.push(`/products?category=${p.categorySlug}`)}
        />
      ))}
    </div>
  );
}
