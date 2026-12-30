import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getAllowedAdminEmails, isSupabaseConfigured } from '@/lib/supabase/env';

export interface AdminSession {
  userId: string;
  email: string;
  role: string;
}

export async function getAdminSession(): Promise<AdminSession | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user || !user.email) return null;

  const emailLower = user.email.toLowerCase();

  // Check admin_profiles first
  const { data: profile } = await supabase
    .from('admin_profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profile?.role) {
    return { userId: user.id, email: user.email, role: profile.role };
  }

  // Fallback allowlist strictly from server env var
  const allowed = getAllowedAdminEmails();
  if (allowed.includes(emailLower)) {
    return { userId: user.id, email: user.email, role: 'owner' };
  }

  return null;
}
