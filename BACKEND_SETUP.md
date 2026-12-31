# SSS Coir — Production Backend, CRM, Notifications & Vercel Setup Guide

Everything in this codebase is wired to **real Supabase PostgreSQL**, **Supabase Auth (RBAC)**, **Supabase Storage (public `media` + private `rfq-attachments`)**, **Supabase Realtime**, **Resend / SMTP**, and the **official Meta WhatsApp Cloud API**.

> **Zero fake states:** Until you fill in the credentials below, the RFQ/Distributor forms will honestly return `503 Database is not configured yet`, and Admin Settings will display **`Not Configured`** for email and WhatsApp.

---

## Step 1 — Supabase Setup (Database, Auth, Storage, Realtime)

1. Create a project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run in order:
   1. `supabase/migrations/001_initial_schema.sql`
   2. `supabase/migrations/002_production_backend_crm.sql`
   3. `supabase/seed.sql`
3. In **Authentication → Users**, disable public sign-ups (**Authentication → Providers → Email → Disable Sign Ups**), then manually create your admin user (e.g., `info@ssscoir.com`).
4. Copy the user's UUID and grant **Super Admin** role in SQL Editor:
   ```sql
   insert into public.admin_profiles (id, email, full_name, role, is_active)
   values ('<AUTH_USER_UUID>', 'info@ssscoir.com', 'SSS Coir Super Admin', 'super_admin', true);
   ```
   Supported RBAC roles:
   - `super_admin` — Full access, admin user roles, delete enquiries/distributors, audit logs
   - `admin` — Enquiries, distributors, CRM, CMS, reports, delete, retries, integration tests
   - `sales_executive` — Enquiries, distributors, CRM, notes, email replies, signed attachments
   - `content_editor` — Website CMS, products, media library, quality & catalogue documents
5. Verify both Storage buckets exist under **Storage**:
   - `media` (Public — CMS images/videos/PDFs)
   - `rfq-attachments` (**Private** — customer uploads served only via 5-minute signed admin URLs)

---

## Step 2 — Email Notifications (Resend OR SMTP)

### Option A — Resend (recommended)
1. Create an account at [resend.com](https://resend.com).
2. Verify your sending domain **`ssscoir.com`** (SPF + DKIM DNS records).
3. Create an API key and set:
   ```env
   RESEND_API_KEY=re_xxxxxxxxx
   EMAIL_FROM="SSS Coir <info@ssscoir.com>"
   ADMIN_NOTIFICATION_EMAIL=info@ssscoir.com
   ```

### Option B — SMTP
Leave `RESEND_API_KEY` empty and set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, and `SMTP_PASS`.

- Admin email subject: `New International RFQ – SSS/RFQ/2026/0001`
- Customer acknowledgement email sent automatically after DB insert.
- Every attempt is recorded in `public.notification_delivery_logs` and can be retried from **Admin → Notifications**.

---

## Step 3 — Official Meta WhatsApp Cloud API

1. Create a Meta App at [developers.facebook.com](https://developers.facebook.com) and add **WhatsApp**.
2. Add your sender phone number and note your **Phone Number ID** and **WhatsApp Business Account ID**.
3. Create a **permanent System User access token** with `whatsapp_business_messaging` permission.
4. Create and submit an approved **Utility** message template (e.g., `sss_new_enquiry_alert`) with 5 body variables (`{{1}}` Reference, `{{2}}` Company, `{{3}}` Contact, `{{4}}` Country, `{{5}}` Products).
5. Add environment variables (server-side only):
   ```env
   WHATSAPP_ACCESS_TOKEN=EAAG...
   WHATSAPP_PHONE_NUMBER_ID=1234567890
   WHATSAPP_BUSINESS_ACCOUNT_ID=9876543210
   WHATSAPP_RECIPIENT_NUMBER=919976644440
   WHATSAPP_TEMPLATE_NAME=sss_new_enquiry_alert
   WHATSAPP_TEMPLATE_LANG=en
   ```
6. Open **Admin → Settings & Security** and click **Test WhatsApp** to verify real delivery.

---

## Step 4 — Optional Spam Protection (Cloudflare Turnstile)

Set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` to enable Turnstile verification inside `POST /api/rfq` and `POST /api/distributors`. Honeypot + rate limiting are always active.

---

## Step 5 — Vercel Production Deployment

1. Open your project on [vercel.com](https://vercel.com) → **Settings → Environment Variables**.
2. Add every key from `.env.example` for **Production** (never commit `.env.local`!).
3. Trigger a fresh deployment from `main`.
4. Test the live checklist:
   - Submit a test RFQ at `https://ssscoir.com/contact` → verify `SSS/RFQ/2026/0001` returned.
   - Submit a test Distributor Registration → verify `SSS/DIST/2026/0001` returned.
   - Sign in at `https://ssscoir.com/admin/login` → confirm Realtime toast, bell count, CRM customer profile, outbox delivery logs, PDF print view, and CSV export.
   - Run **Test Email** and **Test WhatsApp** inside **Settings & Security**.
