import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/cms/auth';
import {
  getPageSections,
  getProductCategories,
  getProducts,
  getSiteSettings,
} from '@/lib/cms/queries';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { getEmailProviderStatus } from '@/lib/email/send-rfq';
import { getWhatsAppStatus } from '@/lib/whatsapp/cloud-api';
import {
  AdminDashboardClient,
  type IntegrationSnapshot,
} from '@/components/admin/AdminDashboardClient';
import type {
  AdminNotification,
  AdminProfile,
  AuditLog,
  CustomerRecord,
  DistributorRegistration,
  DocumentRecord,
  MediaLibraryItem,
  NotificationDeliveryLog,
  RfqInquiry,
} from '@/lib/types/cms';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  if (!isSupabaseConfigured()) {
    redirect('/admin/login');
  }

  const session = await getAdminSession();
  if (!session) {
    redirect('/admin/login');
  }

  const [settings, categories, products, homeSec, aboutSec, contactSec] =
    await Promise.all([
      getSiteSettings(),
      getProductCategories(),
      getProducts({ includeUnpublished: true }),
      getPageSections('home'),
      getPageSections('about'),
      getPageSections('contact'),
    ]);

  const supabase = createSupabaseAdminClient();

  const [
    rfqsRes,
    distRes,
    custRes,
    notifRes,
    logsRes,
    mediaRes,
    qDocsRes,
    cDocsRes,
    usersRes,
    auditRes,
  ] = supabase
    ? await Promise.all([
        supabase.from('rfq_inquiries').select('*').order('created_at', { ascending: false }).limit(250),
        supabase.from('distributor_registrations').select('*').order('created_at', { ascending: false }).limit(150),
        supabase.from('customers').select('*').order('updated_at', { ascending: false }).limit(200),
        supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(60),
        supabase.from('notification_delivery_logs').select('*').order('created_at', { ascending: false }).limit(120),
        supabase.from('media_library').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('quality_documents').select('*').order('sort_order', { ascending: true }),
        supabase.from('catalogue_documents').select('*').order('sort_order', { ascending: true }),
        supabase.from('admin_profiles').select('id, email, full_name, role, is_active, phone, last_login_at, created_at'),
        supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(80),
      ])
    : Array.from({ length: 10 }, () => ({ data: [] }));

  const emailStatus = getEmailProviderStatus();
  const waStatus = getWhatsAppStatus();

  const integrations: IntegrationSnapshot = {
    supabaseConfigured: isSupabaseConfigured(),
    emailConfigured: emailStatus.configured,
    emailProvider: emailStatus.provider,
    emailRecipient: emailStatus.recipient,
    whatsappConfigured: waStatus.configured,
    whatsappRecipient: waStatus.recipient,
    whatsappTemplate: waStatus.templateName,
    turnstileConfigured: Boolean(
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY
    ),
  };

  return (
    <AdminDashboardClient
      userEmail={session.email}
      userRole={session.role}
      initialSettings={settings}
      initialProducts={products}
      categories={categories}
      initialSections={[...homeSec, ...aboutSec, ...contactSec]}
      initialRfqs={(rfqsRes.data ?? []) as RfqInquiry[]}
      initialDistributors={(distRes.data ?? []) as DistributorRegistration[]}
      initialCustomers={(custRes.data ?? []) as CustomerRecord[]}
      initialNotifications={(notifRes.data ?? []) as AdminNotification[]}
      initialDeliveryLogs={(logsRes.data ?? []) as NotificationDeliveryLog[]}
      initialMedia={(mediaRes.data ?? []) as MediaLibraryItem[]}
      initialQualityDocs={(qDocsRes.data ?? []) as DocumentRecord[]}
      initialCatalogueDocs={(cDocsRes.data ?? []) as DocumentRecord[]}
      initialUsers={(usersRes.data ?? []) as AdminProfile[]}
      initialAuditLogs={(auditRes.data ?? []) as AuditLog[]}
      integrations={integrations}
    />
  );
}
