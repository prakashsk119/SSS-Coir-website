import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/cms/auth';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { AdminLoginClient } from '@/components/admin/AdminLoginClient';

export default async function AdminLoginPage() {
  const configured = isSupabaseConfigured();
  if (configured) {
    const session = await getAdminSession();
    if (session) redirect('/admin');
  }
  return <AdminLoginClient configured={configured} />;
}
