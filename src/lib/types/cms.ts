export type Locale = 'en' | 'de' | 'es' | 'fr' | 'ar' | 'ko';

export type LocalizedText = Partial<Record<Locale, string>> & { en: string };

export interface SpecificationItem {
  label: string;
  value: string;
}

export type AdminRole =
  | 'super_admin'
  | 'admin'
  | 'sales_executive'
  | 'content_editor';

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Administrator',
  sales_executive: 'Sales Executive',
  content_editor: 'Content Editor',
};

export interface AdminProfile {
  id: string;
  email: string;
  full_name: string | null;
  role: AdminRole;
  is_active: boolean;
  phone: string | null;
  last_login_at: string | null;
  created_at: string;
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
  logoUrl?: string | null;
  whatsappRecipientNumber?: string | null;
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
  notificationPreferences?: {
    emailEnabled?: boolean;
    whatsappEnabled?: boolean;
    soundEnabled?: boolean;
    browserPushEnabled?: boolean;
  };
  enabledLanguages?: string[];
  appearance?: Record<string, string>;
  privacySettings?: Record<string, unknown>;
  backupConfig?: Record<string, unknown>;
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
  draftStatus?: 'draft' | 'published';
  hsCode?: string | null;
  moqNote?: string | null;
  seoMeta?: Record<string, string>;
  sortOrder: number;
}

export interface AttachmentMeta {
  name: string;
  path: string;
  size: number;
  type: string;
}

export type RfqStatus =
  | 'new'
  | 'contacted'
  | 'under_review'
  | 'quotation_sent'
  | 'negotiation'
  | 'converted'
  | 'rejected'
  | 'closed';

export const RFQ_STATUS_LABELS: Record<RfqStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  under_review: 'Under Review',
  quotation_sent: 'Quotation Sent',
  negotiation: 'Negotiation',
  converted: 'Converted',
  rejected: 'Rejected',
  closed: 'Closed',
};

export type DistributorStatus =
  | 'new'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'more_info_requested';

export const DISTRIBUTOR_STATUS_LABELS: Record<DistributorStatus, string> = {
  new: 'New',
  under_review: 'Under Review',
  approved: 'Approved',
  rejected: 'Rejected',
  more_info_requested: 'More Info Requested',
};

export interface RfqInquiry {
  id: string;
  reference_code: string;
  customer_id?: string | null;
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
  attachments?: AttachmentMeta[];
  privacy_consent?: boolean;
  locale: string;
  source_page: string | null;
  status: RfqStatus;
  assigned_to?: string | null;
  follow_up_date?: string | null;
  internal_notes: string | null;
  archived?: boolean;
  created_at: string;
  updated_at: string;
}

export interface DistributorRegistration {
  id: string;
  reference_code: string;
  customer_id: string | null;
  company_name: string;
  contact_name: string;
  email: string;
  phone: string | null;
  country: string;
  destination_port: string | null;
  region_territory: string | null;
  business_type: string | null;
  annual_volume_estimate: string | null;
  products_of_interest: string[];
  packaging_preference: string | null;
  specification_notes: string | null;
  message: string | null;
  documents: AttachmentMeta[];
  privacy_consent: boolean;
  locale: string;
  status: DistributorStatus;
  assigned_to: string | null;
  follow_up_date: string | null;
  internal_notes: string | null;
  archived: boolean;
  created_at: string;
  updated_at: string;
}

export type CustomerStatus = 'lead' | 'active' | 'negotiation' | 'customer' | 'inactive';

export interface CustomerRecord {
  id: string;
  company_name: string;
  contact_name: string;
  email: string;
  phone: string | null;
  whatsapp: string | null;
  country: string;
  destination_port: string | null;
  product_interests: string[];
  status: CustomerStatus;
  assigned_to: string | null;
  follow_up_date: string | null;
  notes: string | null;
  source: string;
  total_enquiries: number;
  last_enquiry_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CrmActivity {
  id: string;
  entity_type: 'rfq' | 'distributor' | 'customer';
  entity_id: string;
  customer_id: string | null;
  actor_id: string | null;
  actor_email: string | null;
  activity_type: string;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface AdminNotification {
  id: string;
  kind: 'rfq' | 'distributor' | 'system';
  entity_type: 'rfq' | 'distributor' | 'system';
  entity_id: string | null;
  reference_code: string | null;
  title: string;
  body: string | null;
  company_name: string | null;
  customer_name: string | null;
  country: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export type DeliveryStatus =
  | 'pending'
  | 'sent'
  | 'delivered'
  | 'failed'
  | 'not_configured';

export interface NotificationDeliveryLog {
  id: string;
  idempotency_key: string;
  channel: 'admin_email' | 'customer_email' | 'whatsapp' | 'web';
  entity_type: 'rfq' | 'distributor' | 'test';
  entity_id: string | null;
  reference_code: string | null;
  recipient: string;
  subject: string | null;
  provider: string;
  status: DeliveryStatus;
  external_message_id: string | null;
  attempts: number;
  last_error: string | null;
  last_attempt_at: string | null;
  delivered_at: string | null;
  created_at: string;
}

export interface MediaLibraryItem {
  id: string;
  file_name: string;
  storage_path: string;
  public_url: string;
  mime_type: string;
  size_bytes: number;
  folder: string;
  alt_text: string | null;
  media_kind: 'image' | 'video' | 'document';
  created_at: string;
}

export interface DocumentRecord {
  id: string;
  title: LocalizedText;
  description?: LocalizedText;
  document_type?: string;
  language?: string;
  version_label?: string | null;
  storage_path: string | null;
  public_url: string;
  status: 'draft' | 'published';
  sort_order: number;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_email: string | null;
  actor_role: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  changes: Record<string, unknown>;
  created_at: string;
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
