# SSS & COMPANY — SSS Coir (`ssscoir.com`)

International B2B coconut coir export website built with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **Three.js / React Three Fiber / Drei**, **GSAP ScrollTrigger**, **Motion for React**, **Lenis**, **next-intl**, **Supabase (PostgreSQL + Auth + Storage)**, **Zod**, and **Resend / SMTP**.

---

## Truthfulness & CMS Architecture

- Business facts included are strictly limited to what was provided:
  - Company: **SSS & COMPANY**
  - Brand: **SSS Coir**
  - Domain: `https://ssscoir.com`
  - Email: `info@ssscoir.com`
  - WhatsApp: `+91 99766 44440`
  - Location: **Pollachi, Tamil Nadu, India**
- Zero fabricated history, founding years, certifications, factory capacity, export country counts, customer counts, or testimonials.
- Every headline, contact field, product entry, specification, and editorial page section is editable through `/admin`.

---

## Primary Routes

1. `/` — **Home** (Interactive 3D coconut → husk → fibre → compressed coco peat block hero with scroll transformation, scroll-linked material story, product preview, 4-step workflow, Pollachi origin banner, closing RFQ CTA)
2. `/products` — **Products** (Category filters, search, interactive product cards, specification drawer, "Request Quote for This Product" prefill, mathematical Volume & Packaging Estimator)
3. `/about` — **About Us** (Philosophy, Pollachi context, transparent B2B operating pillars)
4. `/contact` — **Contact & RFQ** (Direct email/WhatsApp cards with copy buttons, Zod-validated international RFQ form backed by `POST /api/rfq`)

Utility routes: `/admin/login`, `/admin`, `/privacy`, `/terms`, `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`.

Localized prefixes (via `next-intl`): default English (`/`), plus German (`/de`), Spanish (`/es`), and French (`/fr`).

---

## Quick Start

> **Note:** Install **Node.js 20 LTS** (or newer) if not already installed on your machine.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Visit `http://localhost:3000`.

### Verify Build & Types

```bash
npm run typecheck
npm run lint
npm run build
```

---

## Supabase Setup (CMS + Auth + Storage)

1. Create a Supabase project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/seed.sql`
3. In **Authentication → Users**, create your admin user (e.g., `info@ssscoir.com`).
4. Grant CMS admin role in the SQL Editor:
   ```sql
   insert into public.admin_profiles (id, email, full_name, role)
   values ('<AUTH_USER_UUID>', 'info@ssscoir.com', 'SSS Coir Admin', 'owner');
   ```
5. Fill in `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_ALLOWED_EMAILS=info@ssscoir.com`
6. Sign in at `/admin/login` to edit site settings, hero copy, page sections, products, upload real photography into the `media` Storage bucket, and manage RFQ inquiries (with CSV export).

---

## Email Configuration (RFQ Notifications)

In `.env.local`, configure **either** option:

- **Option A — Resend:** set `RESEND_API_KEY`, `EMAIL_FROM`, and `RFQ_NOTIFY_TO`.
- **Option B — SMTP:** leave `RESEND_API_KEY` empty and set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`.

When neither is set, `POST /api/rfq` still validates via Zod, stores the inquiry in Supabase (if configured), and returns a reference code cleanly.

---

## Media Assets

- `public/images/about-natural-texture.jpg` is a real high-resolution macro texture photograph.
- The remaining product and horizon artwork plates in `public/images/*.svg` are bespoke vector studio illustrations styled to the brand palette so there are zero broken images out of the box.
- You can replace any product image at any time via `/admin` → **Products Catalog → Upload** (Supabase Storage `media` bucket).

### Optional Photorealistic 3D GLB Models (Hero 6-Stage Journey)

The homepage hero (`src/components/three/CoconutJourneyScene.tsx`) runs a continuous `500vh` scroll-controlled 6-stage transformation (complete coconut → peeling husk → fine coir fibres → coco peat particles → rectangular compression → solid coco peat block) using sculpted procedural organic geometry and custom GLSL GPU shaders. To upgrade to scanned/studio GLB assets, drop Draco-compressed files matching the manifest in `src/components/three/coconutAssets.ts`:

- `public/models/coconut-whole.glb`
- `public/models/husk-segments.glb` (6 named peel meshes: `husk_0` … `husk_5`)
- `public/models/coconut-inner.glb`
- `public/models/coco-peat-block.glb` (optional morph target: `compressed`)

---

## Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import into Vercel.
3. Add all environment variables from `.env.example`.
4. Deploy — `next.config.ts` and `manifest.ts` / `sitemap.ts` / `robots.ts` are ready for Vercel production builds.
