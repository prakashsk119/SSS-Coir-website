-- =============================================================================
-- SSS & COMPANY (SSS Coir) — Production Backend, CRM, Outbox & RBAC Migration
-- Run AFTER 001_initial_schema.sql in Supabase SQL Editor (idempotent).
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Upgrade Admin Roles (RBAC)
-- -----------------------------------------------------------------------------
alter table public.admin_profiles drop constraint if exists admin_profiles_role_check;
update public.admin_profiles set role = 'super_admin' where role = 'owner';
update public.admin_profiles set role = 'admin' where role = 'editor';

alter table public.admin_profiles
  add column if not exists is_active boolean not null default true,
  add column if not exists phone text,
  add column if not exists last_login_at timestamptz;

alter table public.admin_profiles
  add constraint admin_profiles_role_check
  check (role in ('super_admin', 'admin', 'sales_executive', 'content_editor'));

create or replace function public.current_admin_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select ap.role
  from public.admin_profiles ap
  where ap.id = auth.uid()
    and ap.is_active = true
  limit 1;
$$;

create or replace function public.is_cms_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_admin_role() in ('super_admin', 'admin', 'sales_executive', 'content_editor');
$$;

create or replace function public.is_super_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_admin_role() in ('super_admin', 'admin');
$$;

create or replace function public.is_sales_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_admin_role() in ('super_admin', 'admin', 'sales_executive');
$$;

create or replace function public.is_content_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_admin_role() in ('super_admin', 'admin', 'content_editor');
$$;

-- -----------------------------------------------------------------------------
-- 2. Atomic Race-Safe Reference Generator (e.g. SSS/RFQ/2026/0001)
-- -----------------------------------------------------------------------------
create table if not exists public.reference_counters (
  prefix text not null,
  year integer not null,
  last_value integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (prefix, year)
);

alter table public.reference_counters enable row level security;

create or replace function public.next_enquiry_reference(p_prefix text default 'RFQ')
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_year integer := extract(year from now())::integer;
  v_next integer;
  v_clean text := upper(regexp_replace(coalesce(p_prefix, 'RFQ'), '[^A-Z0-9]', '', 'g'));
begin
  if v_clean = '' then
    v_clean := 'RFQ';
  end if;

  insert into public.reference_counters (prefix, year, last_value)
  values (v_clean, v_year, 1)
  on conflict (prefix, year)
  do update set
    last_value = public.reference_counters.last_value + 1,
    updated_at = now()
  returning last_value into v_next;

  return format('SSS/%s/%s/%s', v_clean, v_year, lpad(v_next::text, 4, '0'));
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. CRM Customers (deduplicated on normalized business email)
-- -----------------------------------------------------------------------------
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  contact_name text not null,
  email text not null,
  email_normalized text generated always as (lower(trim(email))) stored,
  phone text,
  whatsapp text,
  country text not null,
  destination_port text,
  product_interests jsonb not null default '[]'::jsonb,
  status text not null default 'lead' check (status in ('lead', 'active', 'negotiation', 'customer', 'inactive')),
  assigned_to uuid references public.admin_profiles (id) on delete set null,
  follow_up_date date,
  notes text,
  source text not null default 'rfq',
  total_enquiries integer not null default 0,
  last_enquiry_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_customers_email_norm on public.customers (email_normalized);
create index if not exists idx_customers_country on public.customers (country);
create index if not exists idx_customers_status on public.customers (status);

drop trigger if exists trg_customers_updated_at on public.customers;
create trigger trg_customers_updated_at
  before update on public.customers
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. Upgrade rfq_inquiries & Add Normalized rfq_selected_products
-- -----------------------------------------------------------------------------
alter table public.rfq_inquiries
  add column if not exists customer_id uuid references public.customers (id) on delete set null,
  add column if not exists attachments jsonb not null default '[]'::jsonb,
  add column if not exists privacy_consent boolean not null default false,
  add column if not exists assigned_to uuid references public.admin_profiles (id) on delete set null,
  add column if not exists follow_up_date date,
  add column if not exists archived boolean not null default false,
  add column if not exists idempotency_key text,
  add column if not exists ip_hash text;

alter table public.rfq_inquiries drop constraint if exists rfq_inquiries_status_check;
update public.rfq_inquiries set status = 'under_review' where status = 'reviewing';
update public.rfq_inquiries set status = 'quotation_sent' where status = 'quoted';

alter table public.rfq_inquiries
  add constraint rfq_inquiries_status_check
  check (status in ('new', 'contacted', 'under_review', 'quotation_sent', 'negotiation', 'converted', 'rejected', 'closed'));

create unique index if not exists idx_rfq_idempotency on public.rfq_inquiries (idempotency_key) where idempotency_key is not null;
create index if not exists idx_rfq_country on public.rfq_inquiries (country);
create index if not exists idx_rfq_archived_created on public.rfq_inquiries (archived, created_at desc);
create index if not exists idx_rfq_assigned on public.rfq_inquiries (assigned_to);
create index if not exists idx_rfq_customer on public.rfq_inquiries (customer_id);

create table if not exists public.rfq_selected_products (
  id uuid primary key default gen_random_uuid(),
  rfq_id uuid not null references public.rfq_inquiries (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_slug text,
  product_name text not null,
  specification_notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_rfq_selected_products_rfq on public.rfq_selected_products (rfq_id);
create index if not exists idx_rfq_selected_products_name on public.rfq_selected_products (product_name);

-- -----------------------------------------------------------------------------
-- 5. Distributor Registrations
-- -----------------------------------------------------------------------------
create table if not exists public.distributor_registrations (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  customer_id uuid references public.customers (id) on delete set null,
  company_name text not null,
  contact_name text not null,
  email text not null,
  phone text,
  country text not null,
  destination_port text,
  region_territory text,
  business_type text,
  annual_volume_estimate text,
  products_of_interest jsonb not null default '[]'::jsonb,
  packaging_preference text,
  specification_notes text,
  message text,
  documents jsonb not null default '[]'::jsonb,
  privacy_consent boolean not null default false,
  locale text not null default 'en',
  status text not null default 'new' check (status in ('new', 'under_review', 'approved', 'rejected', 'more_info_requested')),
  assigned_to uuid references public.admin_profiles (id) on delete set null,
  follow_up_date date,
  internal_notes text,
  archived boolean not null default false,
  idempotency_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_dist_idempotency on public.distributor_registrations (idempotency_key) where idempotency_key is not null;
create index if not exists idx_dist_status_created on public.distributor_registrations (status, created_at desc);

drop trigger if exists trg_dist_updated_at on public.distributor_registrations;
create trigger trg_dist_updated_at
  before update on public.distributor_registrations
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. CRM Activities (timestamped history per enquiry / distributor / customer)
-- -----------------------------------------------------------------------------
create table if not exists public.crm_activities (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('rfq', 'distributor', 'customer')),
  entity_id uuid not null,
  customer_id uuid references public.customers (id) on delete set null,
  actor_id uuid references public.admin_profiles (id) on delete set null,
  actor_email text,
  activity_type text not null check (activity_type in ('created', 'note', 'status_change', 'assignment', 'follow_up', 'email_sent', 'email_failed', 'whatsapp_sent', 'whatsapp_opened', 'archived', 'document')),
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_crm_activities_entity on public.crm_activities (entity_type, entity_id, created_at desc);
create index if not exists idx_crm_activities_customer on public.crm_activities (customer_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 7. Persistent Admin Notifications (Realtime-enabled, strictly admin-only)
-- -----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('rfq', 'distributor', 'system')),
  entity_type text not null check (entity_type in ('rfq', 'distributor', 'system')),
  entity_id uuid,
  reference_code text,
  title text not null,
  body text,
  company_name text,
  customer_name text,
  country text,
  is_read boolean not null default false,
  read_by uuid references public.admin_profiles (id) on delete set null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_unread_created on public.notifications (is_read, created_at desc);

-- Enable Supabase Realtime safely for notifications table
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'notifications'
    ) then
      alter publication supabase_realtime add table public.notifications;
    end if;
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- 8. Notification Delivery Outbox / Logs (Idempotent + Retryable)
-- -----------------------------------------------------------------------------
create table if not exists public.notification_delivery_logs (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique,
  channel text not null check (channel in ('admin_email', 'customer_email', 'whatsapp', 'web')),
  entity_type text not null check (entity_type in ('rfq', 'distributor', 'test')),
  entity_id uuid,
  reference_code text,
  recipient text not null,
  subject text,
  provider text not null default 'none',
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'sent', 'delivered', 'failed', 'not_configured')),
  external_message_id text,
  attempts integer not null default 0,
  last_error text,
  last_attempt_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_delivery_logs_status on public.notification_delivery_logs (status, created_at desc);
create index if not exists idx_delivery_logs_entity on public.notification_delivery_logs (entity_type, entity_id);

drop trigger if exists trg_delivery_logs_updated_at on public.notification_delivery_logs;
create trigger trg_delivery_logs_updated_at
  before update on public.notification_delivery_logs
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 9. Extend site_settings & products for full CMS control
-- -----------------------------------------------------------------------------
alter table public.site_settings
  add column if not exists logo_url text,
  add column if not exists whatsapp_recipient_number text default '+91 99766 44440',
  add column if not exists notification_preferences jsonb not null default '{"emailEnabled":true,"whatsappEnabled":true,"soundEnabled":false,"browserPushEnabled":false}'::jsonb,
  add column if not exists enabled_languages jsonb not null default '["en","es","ar","fr","ko"]'::jsonb,
  add column if not exists appearance jsonb not null default '{}'::jsonb,
  add column if not exists privacy_settings jsonb not null default '{}'::jsonb,
  add column if not exists backup_config jsonb not null default '{}'::jsonb;

alter table public.products
  add column if not exists draft_status text not null default 'published' check (draft_status in ('draft', 'published')),
  add column if not exists seo_meta jsonb not null default '{}'::jsonb,
  add column if not exists hs_code text,
  add column if not exists moq_note text;

-- -----------------------------------------------------------------------------
-- 10. Media Library, Quality Documents & Catalogue Documents
-- -----------------------------------------------------------------------------
create table if not exists public.media_library (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  storage_path text not null,
  public_url text not null,
  mime_type text not null,
  size_bytes bigint not null default 0,
  folder text not null default 'general',
  alt_text text,
  media_kind text not null default 'image' check (media_kind in ('image', 'video', 'document')),
  uploaded_by uuid references public.admin_profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.quality_documents (
  id uuid primary key default gen_random_uuid(),
  title jsonb not null default '{}'::jsonb,
  description jsonb not null default '{}'::jsonb,
  document_type text not null default 'quality_sheet',
  storage_path text,
  public_url text not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.catalogue_documents (
  id uuid primary key default gen_random_uuid(),
  title jsonb not null default '{}'::jsonb,
  language text not null default 'en',
  version_label text,
  storage_path text,
  public_url text not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_quality_docs_updated_at on public.quality_documents;
create trigger trg_quality_docs_updated_at
  before update on public.quality_documents
  for each row execute function public.set_updated_at();

drop trigger if exists trg_catalogue_docs_updated_at on public.catalogue_documents;
create trigger trg_catalogue_docs_updated_at
  before update on public.catalogue_documents
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 11. Immutable Audit Logs
-- -----------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.admin_profiles (id) on delete set null,
  actor_email text,
  actor_role text,
  action text not null,
  resource_type text not null,
  resource_id text,
  changes jsonb not null default '{}'::jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.audit_logs (created_at desc);

-- -----------------------------------------------------------------------------
-- 12. Strict Row Level Security (RLS)
-- -----------------------------------------------------------------------------
alter table public.customers enable row level security;
alter table public.rfq_selected_products enable row level security;
alter table public.distributor_registrations enable row level security;
alter table public.crm_activities enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_delivery_logs enable row level security;
alter table public.media_library enable row level security;
alter table public.quality_documents enable row level security;
alter table public.catalogue_documents enable row level security;
alter table public.audit_logs enable row level security;

-- Drop/recreate strict policies cleanly
drop policy if exists "customers_admin_all" on public.customers;
create policy "customers_admin_all"
  on public.customers for all
  using (public.is_sales_or_admin())
  with check (public.is_sales_or_admin());

drop policy if exists "rfq_selected_products_public_insert" on public.rfq_selected_products;
create policy "rfq_selected_products_public_insert"
  on public.rfq_selected_products for insert
  with check (true);

drop policy if exists "rfq_selected_products_admin_select" on public.rfq_selected_products;
create policy "rfq_selected_products_admin_select"
  on public.rfq_selected_products for select
  using (public.is_sales_or_admin());

drop policy if exists "dist_public_insert" on public.distributor_registrations;
create policy "dist_public_insert"
  on public.distributor_registrations for insert
  with check (true);

drop policy if exists "dist_admin_select" on public.distributor_registrations;
create policy "dist_admin_select"
  on public.distributor_registrations for select
  using (public.is_sales_or_admin());

drop policy if exists "dist_admin_update" on public.distributor_registrations;
create policy "dist_admin_update"
  on public.distributor_registrations for update
  using (public.is_sales_or_admin())
  with check (public.is_sales_or_admin());

drop policy if exists "dist_admin_delete" on public.distributor_registrations;
create policy "dist_admin_delete"
  on public.distributor_registrations for delete
  using (public.is_super_or_admin());

drop policy if exists "crm_activities_admin_all" on public.crm_activities;
create policy "crm_activities_admin_all"
  on public.crm_activities for all
  using (public.is_sales_or_admin())
  with check (public.is_sales_or_admin());

-- Notifications: STRICTLY authenticated admins only (never public!)
drop policy if exists "notifications_admin_select" on public.notifications;
create policy "notifications_admin_select"
  on public.notifications for select
  using (public.is_cms_admin());

drop policy if exists "notifications_admin_update" on public.notifications;
create policy "notifications_admin_update"
  on public.notifications for update
  using (public.is_cms_admin())
  with check (public.is_cms_admin());

drop policy if exists "delivery_logs_admin_select" on public.notification_delivery_logs;
create policy "delivery_logs_admin_select"
  on public.notification_delivery_logs for select
  using (public.is_super_or_admin());

drop policy if exists "media_library_public_read" on public.media_library;
create policy "media_library_public_read"
  on public.media_library for select
  using (true);

drop policy if exists "media_library_editor_write" on public.media_library;
create policy "media_library_editor_write"
  on public.media_library for all
  using (public.is_content_or_admin())
  with check (public.is_content_or_admin());

drop policy if exists "quality_docs_public_read" on public.quality_documents;
create policy "quality_docs_public_read"
  on public.quality_documents for select
  using (status = 'published' or public.is_content_or_admin());

drop policy if exists "quality_docs_editor_write" on public.quality_documents;
create policy "quality_docs_editor_write"
  on public.quality_documents for all
  using (public.is_content_or_admin())
  with check (public.is_content_or_admin());

drop policy if exists "catalogue_docs_public_read" on public.catalogue_documents;
create policy "catalogue_docs_public_read"
  on public.catalogue_documents for select
  using (status = 'published' or public.is_content_or_admin());

drop policy if exists "catalogue_docs_editor_write" on public.catalogue_documents;
create policy "catalogue_docs_editor_write"
  on public.catalogue_documents for all
  using (public.is_content_or_admin())
  with check (public.is_content_or_admin());

drop policy if exists "audit_logs_super_admin_read" on public.audit_logs;
create policy "audit_logs_super_admin_read"
  on public.audit_logs for select
  using (public.is_super_or_admin());

-- Tighten rfq_inquiries delete permission to super_admin / admin only
drop policy if exists "rfq_inquiries_admin_delete" on public.rfq_inquiries;
create policy "rfq_inquiries_admin_delete"
  on public.rfq_inquiries for delete
  using (public.is_super_or_admin());

-- Tighten admin_profiles write access to super_admin only
drop policy if exists "admin_profiles_super_write" on public.admin_profiles;
create policy "admin_profiles_super_write"
  on public.admin_profiles for all
  using (public.current_admin_role() = 'super_admin')
  with check (public.current_admin_role() = 'super_admin');

-- -----------------------------------------------------------------------------
-- 13. Private Storage Bucket for RFQ & Distributor Attachments
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'rfq-attachments',
  'rfq-attachments',
  false,
  10485760,
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do nothing;

drop policy if exists "rfq_attachments_admin_select" on storage.objects;
create policy "rfq_attachments_admin_select"
  on storage.objects for select
  using (bucket_id = 'rfq-attachments' and public.is_sales_or_admin());

drop policy if exists "rfq_attachments_admin_delete" on storage.objects;
create policy "rfq_attachments_admin_delete"
  on storage.objects for delete
  using (bucket_id = 'rfq-attachments' and public.is_super_or_admin());
