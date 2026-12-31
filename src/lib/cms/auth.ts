import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getAllowedAdminEmails, isSupabaseConfigured } from '@/lib/supabase/env';
import type { AdminRole } from '@/lib/types/cms';

export interface AdminSession {
  userId: string;
  email: string;
  fullName: string | null;
  role: AdminRole;
}

function normalizeRole(role: string): AdminRole {
  if (role === 'owner' || role === 'super_admin') return 'super_admin';
  if (role === 'admin') return 'admin';
  if (role === 'sales_executive') return 'sales_executive';
  if (role === 'content_editor' || role === 'editor') return 'content_editor';
  return 'sales_executive';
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

  const { data: profile } = await supabase
    .from('admin_profiles')
    .select('role, full_name, is_active')
    .eq('id', user.id)
    .maybeSingle();

  if (profile) {
    if (profile.is_active === false) return null;
    return {
      userId: user.id,
      email: user.email,
      fullName: profile.full_name || null,
      role: normalizeRole(String(profile.role)),
    };
  }

  // Bootstrap allowlist strictly from server env var
  const allowed = getAllowedAdminEmails();
  if (allowed.includes(emailLower)) {
    return {
      userId: user.id,
      email: user.email,
      fullName: 'Bootstrap Super Admin',
      role: 'super_admin',
    };
  }

  return null;
}

export function hasRole(session: AdminSession | null, allowed: AdminRole[]): boolean {
  if (!session) return false;
  return allowed.includes(session.role);
}

export const ROLE_GROUPS = {
  anyAdmin: ['super_admin', 'admin', 'sales_executive', 'content_editor'] as AdminRole[],
  superOnly: ['super_admin'] as AdminRole[],
  superOrAdmin: ['super_admin', 'admin'] as AdminRole[],
  salesOrAdmin: ['super_admin', 'admin', 'sales_executive'] as AdminRole[],
  contentOrAdmin: ['super_admin', 'admin', 'content_editor'] as AdminRole[],
};
