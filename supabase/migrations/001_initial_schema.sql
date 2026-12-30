-- =============================================================================
-- SSS & COMPANY (SSS Coir) — Supabase PostgreSQL Schema
-- Run via Supabase SQL Editor or `supabase db push`
-- =============================================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Admin Profiles (links auth.users to CMS permissions)
-- -----------------------------------------------------------------------------
create table if not exists public.admin_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text,
  role text not null default 'editor' check (role in ('owner', 'admin', 'editor')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_cms_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_profiles ap
    where ap.id = auth.uid()
      and ap.role in ('owner', 'admin', 'editor')
  );
$$;

-- -----------------------------------------------------------------------------
-- 2. Updated-at Trigger Helper
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. Site Settings (Singleton CMS record)
-- -----------------------------------------------------------------------------
create table if not exists public.site_settings (
  id text primary key default 'primary' check (id = 'primary'),
  company_name text not null default 'SSS & COMPANY',
  brand_name text not null default 'SSS Coir',
  domain text not null default 'https://ssscoir.com',
  email text not null default 'info@ssscoir.com',
  whatsapp text not null default '+91 99766 44440',
  phone text not null default '+91 99766 44440',
  location text not null default 'Pollachi, Tamil Nadu, India',
  hero_headline jsonb not null default '{"en":"Rooted in Nature. Connected to the World."}'::jsonb,
  hero_subheadline jsonb not null default '{"en":"Discover coconut coir solutions for international business requirements."}'::jsonb,
  hero_primary_cta jsonb not null default '{"en":"Explore Products"}'::jsonb,
  hero_secondary_cta jsonb not null default '{"en":"Request a Quote"}'::jsonb,
  footer_note jsonb not null default '{"en":"Coconut coir and related products supplied from Pollachi, Tamil Nadu, India for commercial buyers worldwide."}'::jsonb,
  social_links jsonb not null default '{}'::jsonb,
  seo_defaults jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. Editable Page Sections
-- -----------------------------------------------------------------------------
create table if not exists public.page_sections (
  id uuid primary key default gen_random_uuid(),
  page_slug text not null,
  section_key text not null,
  eyebrow jsonb not null default '{}'::jsonb,
  heading jsonb not null default '{}'::jsonb,
  body jsonb not null default '{}'::jsonb,
  cta_label jsonb not null default '{}'::jsonb,
  cta_href text,
  media_url text,
  metadata jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (page_slug, section_key)
);

create trigger trg_page_sections_updated_at
  before update on public.page_sections
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. Product Categories
-- -----------------------------------------------------------------------------
create table if not exists public.product_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name jsonb not null default '{}'::jsonb,
  description jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_product_categories_updated_at
  before update on public.product_categories
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. Products
-- -----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category_slug text not null references public.product_categories (slug) on update cascade on delete restrict,
  name jsonb not null default '{}'::jsonb,
  short_summary jsonb not null default '{}'::jsonb,
  description jsonb not null default '{}'::jsonb,
  image_url text not null,
  gallery jsonb not null default '[]'::jsonb,
  specifications jsonb not null default '[]'::jsonb,
  packaging_options jsonb not null default '[]'::jsonb,
  applications jsonb not null default '[]'::jsonb,
  is_featured boolean not null default false,
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products (category_slug);
create index if not exists idx_products_published_order on public.products (is_published, sort_order);

create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. RFQ Inquiries
-- -----------------------------------------------------------------------------
create table if not exists public.rfq_inquiries (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  company_name text not null,
  contact_name text not null,
  email text not null,
  phone text,
  country text not null,
  destination_port text,
  products_of_interest jsonb not null default '[]'::jsonb,
  quantity text,
  unit text,
  incoterms text,
  packaging_preference text,
  specification_notes text,
  sample_requested boolean not null default false,
  message text,
  locale text not null default 'en',
  source_page text,
  status text not null default 'new' check (status in ('new', 'reviewing', 'quoted', 'closed')),
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_rfq_inquiries_status_created on public.rfq_inquiries (status, created_at desc);

create trigger trg_rfq_inquiries_updated_at
  before update on public.rfq_inquiries
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 8. Row Level Security (RLS)
-- -----------------------------------------------------------------------------
alter table public.admin_profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.page_sections enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.rfq_inquiries enable row level security;

-- admin_profiles: admins see their own row / owners see all
create policy "admin_profiles_select_self_or_admin"
  on public.admin_profiles for select
  using (auth.uid() = id or public.is_cms_admin());

-- site_settings: public read, admin write
create policy "site_settings_public_read"
  on public.site_settings for select
  using (true);

create policy "site_settings_admin_all"
  on public.site_settings for all
  using (public.is_cms_admin())
  with check (public.is_cms_admin());

-- page_sections: public read published, admin write
create policy "page_sections_public_read"
  on public.page_sections for select
  using (is_published = true or public.is_cms_admin());

create policy "page_sections_admin_all"
  on public.page_sections for all
  using (public.is_cms_admin())
  with check (public.is_cms_admin());

-- product_categories: public read published, admin write
create policy "product_categories_public_read"
  on public.product_categories for select
  using (is_published = true or public.is_cms_admin());

create policy "product_categories_admin_all"
  on public.product_categories for all
  using (public.is_cms_admin())
  with check (public.is_cms_admin());

-- products: public read published, admin write
create policy "products_public_read"
  on public.products for select
  using (is_published = true or public.is_cms_admin());

create policy "products_admin_all"
  on public.products for all
  using (public.is_cms_admin())
  with check (public.is_cms_admin());

-- rfq_inquiries: anyone can submit (insert); only admins can read/update/delete
create policy "rfq_inquiries_public_insert"
  on public.rfq_inquiries for insert
  with check (true);

create policy "rfq_inquiries_admin_select"
  on public.rfq_inquiries for select
  using (public.is_cms_admin());

create policy "rfq_inquiries_admin_update"
  on public.rfq_inquiries for update
  using (public.is_cms_admin())
  with check (public.is_cms_admin());

create policy "rfq_inquiries_admin_delete"
  on public.rfq_inquiries for delete
  using (public.is_cms_admin());

-- -----------------------------------------------------------------------------
-- 9. Storage Bucket for CMS Media
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml', 'video/mp4']
)
on conflict (id) do nothing;

create policy "media_public_read"
  on storage.objects for select
  using (bucket_id = 'media');

create policy "media_admin_insert"
  on storage.objects for insert
  with check (bucket_id = 'media' and public.is_cms_admin());

create policy "media_admin_update"
  on storage.objects for update
  using (bucket_id = 'media' and public.is_cms_admin());

create policy "media_admin_delete"
  on storage.objects for delete
  using (bucket_id = 'media' and public.is_cms_admin());
