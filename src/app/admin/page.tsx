import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/cms/auth';
import {
  getPageSections,
  getProductCategories,
  getProducts,
  getSiteSettings,
} from '@/lib/cms/queries';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { AdminDashboardClient } from '@/components/admin/AdminDashboardClient';
import type { RfqInquiry } from '@/lib/types/cms';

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

  let rfqs: RfqInquiry[] = [];
  const supabase = createSupabaseAdminClient() || (await createSupabaseServerClient());
  if (supabase) {
    const { data } = await supabase
      .from('rfq_inquiries')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);
    if (data) rfqs = data as RfqInquiry[];
  }

  return (
    <AdminDashboardClient
      userEmail={session.email}
      initialSettings={settings}
      initialProducts={products}
      categories={categories}
      initialSections={[...homeSec, ...aboutSec, ...contactSec]}
      initialRfqs={rfqs}
    />
  );
}
