import { unstable_cache } from 'next/cache';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_PAGE_SECTIONS,
  DEFAULT_PRODUCTS,
  DEFAULT_SITE_SETTINGS,
} from './default-data';
import type {
  LocalizedText,
  PageSection,
  ProductCategory,
  ProductItem,
  SiteSettings,
  SpecificationItem,
} from '@/lib/types/cms';

function mapSettingsRow(row: Record<string, unknown>): SiteSettings {
  return {
    id: String(row.id ?? 'primary'),
    companyName: String(row.company_name ?? DEFAULT_SITE_SETTINGS.companyName),
    brandName: String(row.brand_name ?? DEFAULT_SITE_SETTINGS.brandName),
    domain: String(row.domain ?? DEFAULT_SITE_SETTINGS.domain),
    email: String(row.email ?? DEFAULT_SITE_SETTINGS.email),
    whatsapp: String(row.whatsapp ?? DEFAULT_SITE_SETTINGS.whatsapp),
    phone: String(row.phone ?? DEFAULT_SITE_SETTINGS.phone),
    location: String(row.location ?? DEFAULT_SITE_SETTINGS.location),
    heroHeadline:
      (row.hero_headline as LocalizedText) ?? DEFAULT_SITE_SETTINGS.heroHeadline,
    heroSubheadline:
      (row.hero_subheadline as LocalizedText) ??
      DEFAULT_SITE_SETTINGS.heroSubheadline,
    heroPrimaryCta:
      (row.hero_primary_cta as LocalizedText) ??
      DEFAULT_SITE_SETTINGS.heroPrimaryCta,
    heroSecondaryCta:
      (row.hero_secondary_cta as LocalizedText) ??
      DEFAULT_SITE_SETTINGS.heroSecondaryCta,
    footerNote:
      (row.footer_note as LocalizedText) ?? DEFAULT_SITE_SETTINGS.footerNote,
    socialLinks: (row.social_links as Record<string, string>) ?? {},
    seoDefaults:
      (row.seo_defaults as SiteSettings['seoDefaults']) ??
      DEFAULT_SITE_SETTINGS.seoDefaults,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapCategoryRow(row: Record<string, unknown>): ProductCategory {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: (row.name as LocalizedText) ?? { en: String(row.slug) },
    description: (row.description as LocalizedText) ?? { en: '' },
    sortOrder: Number(row.sort_order ?? 0),
    isPublished: Boolean(row.is_published ?? true),
  };
}

function mapProductRow(row: Record<string, unknown>): ProductItem {
  return {
    id: String(row.id),
    slug: String(row.slug),
    categorySlug: String(row.category_slug),
    name: (row.name as LocalizedText) ?? { en: String(row.slug) },
    shortSummary: (row.short_summary as LocalizedText) ?? { en: '' },
    description: (row.description as LocalizedText) ?? { en: '' },
    imageUrl: String(row.image_url ?? '/images/product-coco-peat.svg'),
    gallery: Array.isArray(row.gallery) ? (row.gallery as string[]) : [],
    specifications: Array.isArray(row.specifications)
      ? (row.specifications as SpecificationItem[])
      : [],
    packagingOptions: Array.isArray(row.packaging_options)
      ? (row.packaging_options as string[])
      : [],
    applications: Array.isArray(row.applications)
      ? (row.applications as string[])
      : [],
    isFeatured: Boolean(row.is_featured ?? false),
    isPublished: Boolean(row.is_published ?? true),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapSectionRow(row: Record<string, unknown>): PageSection {
  return {
    id: String(row.id),
    pageSlug: String(row.page_slug),
    sectionKey: String(row.section_key),
    eyebrow: (row.eyebrow as LocalizedText) ?? { en: '' },
    heading: (row.heading as LocalizedText) ?? { en: '' },
    body: (row.body as LocalizedText) ?? { en: '' },
    ctaLabel: (row.cta_label as LocalizedText) ?? undefined,
    ctaHref: row.cta_href ? String(row.cta_href) : null,
    mediaUrl: row.media_url ? String(row.media_url) : null,
    metadata: (row.metadata as Record<string, unknown>) ?? {},
    sortOrder: Number(row.sort_order ?? 0),
    isPublished: Boolean(row.is_published ?? true),
  };
}

export async function getSiteSettings(): Promise<SiteSettings> {
  if (!isSupabaseConfigured()) return DEFAULT_SITE_SETTINGS;
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return DEFAULT_SITE_SETTINGS;
    const { data, error } = await supabase
      .from('site_settings')
      .select('*')
      .eq('id', 'primary')
      .maybeSingle();
    if (error || !data) return DEFAULT_SITE_SETTINGS;
    return mapSettingsRow(data as Record<string, unknown>);
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function getProductCategories(): Promise<ProductCategory[]> {
  if (!isSupabaseConfigured()) return DEFAULT_CATEGORIES;
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return DEFAULT_CATEGORIES;
    const { data, error } = await supabase
      .from('product_categories')
      .select('*')
      .eq('is_published', true)
      .order('sort_order', { ascending: true });
    if (error || !data || data.length === 0) return DEFAULT_CATEGORIES;
    return data.map((row) => mapCategoryRow(row as Record<string, unknown>));
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

export async function getProducts(options?: {
  featuredOnly?: boolean;
  includeUnpublished?: boolean;
}): Promise<ProductItem[]> {
  if (!isSupabaseConfigured()) {
    const base = options?.featuredOnly
      ? DEFAULT_PRODUCTS.filter((p) => p.isFeatured)
      : DEFAULT_PRODUCTS;
    return base;
  }
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return DEFAULT_PRODUCTS;
    let query = supabase
      .from('products')
      .select('*')
      .order('sort_order', { ascending: true });

    if (!options?.includeUnpublished) {
      query = query.eq('is_published', true);
    }
    if (options?.featuredOnly) {
      query = query.eq('is_featured', true);
    }

    const { data, error } = await query;
    if (error || !data || data.length === 0) {
      return options?.featuredOnly
        ? DEFAULT_PRODUCTS.filter((p) => p.isFeatured)
        : DEFAULT_PRODUCTS;
    }
    return data.map((row) => mapProductRow(row as Record<string, unknown>));
  } catch {
    return options?.featuredOnly
      ? DEFAULT_PRODUCTS.filter((p) => p.isFeatured)
      : DEFAULT_PRODUCTS;
  }
}

export async function getPageSections(pageSlug: string): Promise<PageSection[]> {
  const fallback = DEFAULT_PAGE_SECTIONS.filter((s) => s.pageSlug === pageSlug);
  if (!isSupabaseConfigured()) return fallback;
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return fallback;
    const { data, error } = await supabase
      .from('page_sections')
      .select('*')
      .eq('page_slug', pageSlug)
      .eq('is_published', true)
      .order('sort_order', { ascending: true });
    if (error || !data || data.length === 0) return fallback;
    return data.map((row) => mapSectionRow(row as Record<string, unknown>));
  } catch {
    return fallback;
  }
}

export const getCachedSiteSettings = unstable_cache(
  getSiteSettings,
  ['site-settings'],
  { revalidate: 60, tags: ['cms', 'site-settings'] }
);
