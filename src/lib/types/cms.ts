export type Locale = 'en' | 'de' | 'es' | 'fr';

export type LocalizedText = Partial<Record<Locale, string>> & { en: string };

export interface SpecificationItem {
  label: string;
  value: string;
}

export interface SiteSettings {
  id: string;
  companyName: string;
  brandName: string;
  domain: string;
  email: string;
  whatsapp: string;
  phone: string;
  location: string;
  heroHeadline: LocalizedText;
  heroSubheadline: LocalizedText;
  heroPrimaryCta: LocalizedText;
  heroSecondaryCta: LocalizedText;
  footerNote: LocalizedText;
  socialLinks: Record<string, string>;
  seoDefaults: {
    title?: string;
    description?: string;
    ogImage?: string;
  };
  updatedAt?: string;
}

export interface PageSection {
  id: string;
  pageSlug: string;
  sectionKey: string;
  eyebrow: LocalizedText;
  heading: LocalizedText;
  body: LocalizedText;
  ctaLabel?: LocalizedText;
  ctaHref?: string | null;
  mediaUrl?: string | null;
  metadata?: Record<string, unknown>;
  sortOrder: number;
  isPublished: boolean;
}

export interface ProductCategory {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  sortOrder: number;
  isPublished: boolean;
}

export interface ProductItem {
  id: string;
  slug: string;
  categorySlug: string;
  name: LocalizedText;
  shortSummary: LocalizedText;
  description: LocalizedText;
  imageUrl: string;
  gallery: string[];
  specifications: SpecificationItem[];
  packagingOptions: string[];
  applications: string[];
  isFeatured: boolean;
  isPublished: boolean;
  sortOrder: number;
}

export type RfqStatus = 'new' | 'reviewing' | 'quoted' | 'closed';

export interface RfqInquiry {
  id: string;
  reference_code: string;
  company_name: string;
  contact_name: string;
  email: string;
  phone: string | null;
  country: string;
  destination_port: string | null;
  products_of_interest: string[];
  quantity: string | null;
  unit: string | null;
  incoterms: string | null;
  packaging_preference: string | null;
  specification_notes: string | null;
  sample_requested: boolean;
  message: string | null;
  locale: string;
  source_page: string | null;
  status: RfqStatus;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
}

export function getLocalized(
  text: LocalizedText | undefined | null,
  locale: string,
  fallback = ''
): string {
  if (!text) return fallback;
  const key = locale as Locale;
  return text[key]?.trim() || text.en?.trim() || fallback;
}
