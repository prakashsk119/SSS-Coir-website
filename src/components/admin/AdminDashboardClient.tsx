'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BarChart3,
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Globe,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Package,
  Paperclip,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Settings,
  Shield,
  Trash2,
  Upload,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { cn, csvEscape, formatWhatsAppHref } from '@/lib/utils';
import {
  ADMIN_ROLE_LABELS,
  DISTRIBUTOR_STATUS_LABELS,
  RFQ_STATUS_LABELS,
  type AdminNotification,
  type AdminProfile,
  type AdminRole,
  type AuditLog,
  type CrmActivity,
  type CustomerRecord,
  type CustomerStatus,
  type DistributorRegistration,
  type DistributorStatus,
  type DocumentRecord,
  type MediaLibraryItem,
  type NotificationDeliveryLog,
  type PageSection,
  type ProductCategory,
  type ProductItem,
  type RfqInquiry,
  type RfqStatus,
  type SiteSettings,
} from '@/lib/types/cms';
import { HorizontalBarList, MonthlyTrendChart } from './AdminCharts';

type AdminTab =
  | 'overview'
  | 'enquiries'
  | 'distributors'
  | 'crm'
  | 'notifications'
  | 'cms'
  | 'documents'
  | 'reports'
  | 'settings';

export interface IntegrationSnapshot {
  supabaseConfigured: boolean;
  emailConfigured: boolean;
  emailProvider: string;
  emailRecipient: string;
  whatsappConfigured: boolean;
  whatsappRecipient: string;
  whatsappTemplate: string | null;
  turnstileConfigured: boolean;
}

export function AdminDashboardClient({
  userEmail,
  userRole,
  initialSettings,
  initialProducts,
  categories,
  initialSections,
  initialRfqs,
  initialDistributors,
  initialCustomers,
  initialNotifications,
  initialDeliveryLogs,
  initialMedia,
  initialQualityDocs,
  initialCatalogueDocs,
  initialUsers,
  initialAuditLogs,
  integrations,
}: {
  userEmail: string;
  userRole: AdminRole;
  initialSettings: SiteSettings;
  initialProducts: ProductItem[];
  categories: ProductCategory[];
  initialSections: PageSection[];
  initialRfqs: RfqInquiry[];
  initialDistributors: DistributorRegistration[];
  initialCustomers: CustomerRecord[];
  initialNotifications: AdminNotification[];
  initialDeliveryLogs: NotificationDeliveryLog[];
  initialMedia: MediaLibraryItem[];
  initialQualityDocs: DocumentRecord[];
  initialCatalogueDocs: DocumentRecord[];
  initialUsers: AdminProfile[];
  initialAuditLogs: AuditLog[];
  integrations: IntegrationSnapshot;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState<{ title: string; body?: string } | null>(null);
  const [bellOpen, setBellOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(
    Boolean(initialSettings.notificationPreferences?.soundEnabled)
  );
  const [busy, setBusy] = useState(false);

  const [settings, setSettings] = useState(initialSettings);
  const [products, setProducts] = useState(initialProducts);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [sections, setSections] = useState(initialSections);
  const [rfqs, setRfqs] = useState(initialRfqs);
  const [distributors, setDistributors] = useState(initialDistributors);
  const [customers, setCustomers] = useState(initialCustomers);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [deliveryLogs, setDeliveryLogs] = useState(initialDeliveryLogs);
  const [media, setMedia] = useState(initialMedia);
  const [qualityDocs, setQualityDocs] = useState(initialQualityDocs);
  const [catalogueDocs, setCatalogueDocs] = useState(initialCatalogueDocs);
  const [users, setUsers] = useState(initialUsers);
  const [auditLogs] = useState(initialAuditLogs);

  // Filters & active detail drawer
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [showArchived, setShowArchived] = useState(false);
  const [crmView, setCrmView] = useState<'table' | 'kanban'>('table');
  const [activeRfq, setActiveRfq] = useState<RfqInquiry | null>(null);
  const [activities, setActivities] = useState<CrmActivity[]>([]);
  const [noteInput, setNoteInput] = useState('');
  const [replySubject, setReplySubject] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [cmsSubTab, setCmsSubTab] = useState<'settings' | 'products' | 'sections'>('settings');
  const [testEmailTo, setTestEmailTo] = useState(integrations.emailRecipient);
  const [testWaTo, setTestWaTo] = useState(integrations.whatsappRecipient);
  const [testResult, setTestResult] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);

  const notify = (title: string, body?: string) => {
    setToast({ title, body });
    window.setTimeout(() => setToast(null), 4200);
  };

  const playChime = () => {
    if (!soundEnabled) return;
    try {
      const ctx = audioCtxRef.current || new AudioContext();
      audioCtxRef.current = ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch {
      // Audio blocked by browser policy
    }
  };

  // Real-time authenticated Supabase subscription on public.notifications
  useEffect(() => {
    if (!integrations.supabaseConfigured) return;
    let channel: ReturnType<ReturnType<typeof createSupabaseBrowserClient>['channel']> | null =
      null;
    try {
      const supabase = createSupabaseBrowserClient();
      channel = supabase
        .channel('admin-notifications-live')
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'notifications' },
          (payload) => {
            const incoming = payload.new as AdminNotification;
            setNotifications((prev) => [incoming, ...prev]);
            notify(incoming.title, `${incoming.customer_name || ''} · ${incoming.country || ''} (${incoming.reference_code || ''})`);
            playChime();
            if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
              new Notification(incoming.title, {
                body: incoming.body || incoming.reference_code || '',
              });
            }
          }
        )
        .subscribe();
    } catch {
      // Subscription skipped if session/env missing
    }
    return () => {
      if (channel) {
        try {
          createSupabaseBrowserClient().removeChannel(channel);
        } catch {
          // ignore
        }
      }
    };
  }, [integrations.supabaseConfigured]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  // Real database statistics (zero fabricated numbers!)
  const stats = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const activeRfqs = rfqs.filter((r) => !r.archived);
    const total = activeRfqs.length;
    const newCount = activeRfqs.filter((r) => r.status === 'new').length;
    const today = activeRfqs.filter((r) => r.created_at.slice(0, 10) === todayStr).length;
    const pending = activeRfqs.filter((r) =>
      ['new', 'contacted', 'under_review', 'negotiation'].includes(r.status)
    ).length;
    const quoted = activeRfqs.filter((r) => r.status === 'quotation_sent').length;
    const converted = activeRfqs.filter((r) => r.status === 'converted').length;
    const conversionRate = total > 0 ? ((converted / total) * 100).toFixed(1) : '0.0';

    const countryCounts = new Map<string, number>();
    const productCounts = new Map<string, number>();
    const monthCounts = new Map<string, number>();

    activeRfqs.forEach((r) => {
      const c = r.country || 'Unknown';
      countryCounts.set(c, (countryCounts.get(c) || 0) + 1);
      (r.products_of_interest || []).forEach((p) => {
        productCounts.set(p, (productCounts.get(p) || 0) + 1);
      });
      const ym = r.created_at.slice(0, 7);
      monthCounts.set(ym, (monthCounts.get(ym) || 0) + 1);
    });

    const now = new Date();
    const monthlyTrend = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      return {
        label: d.toLocaleString('en-US', { month: 'short' }),
        count: monthCounts.get(ym) || 0,
      };
    });

    return {
      total,
      newCount,
      today,
      pending,
      quoted,
      converted,
      conversionRate,
      distCount: distributors.filter((d) => !d.archived).length,
      followUpsDue: activeRfqs.filter((r) => r.follow_up_date).length,
      byCountry: Array.from(countryCounts.entries())
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8),
      byProduct: Array.from(productCounts.entries())
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8),
      monthlyTrend,
    };
  }, [rfqs, distributors]);

  const countries = useMemo(
    () => Array.from(new Set(rfqs.map((r) => r.country).filter(Boolean))).sort(),
    [rfqs]
  );

  const filteredRfqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rfqs.filter((r) => {
      if (Boolean(r.archived) !== showArchived) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (countryFilter !== 'all' && r.country !== countryFilter) return false;
      if (!q) return true;
      return (
        r.company_name.toLowerCase().includes(q) ||
        r.contact_name.toLowerCase().includes(q) ||
        r.reference_code.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q)
      );
    });
  }, [rfqs, searchQuery, statusFilter, countryFilter, showArchived]);

  const openRfqDetail = async (r: RfqInquiry) => {
    setActiveRfq(r);
    setReplySubject(`Re: ${r.reference_code} – SSS & COMPANY`);
    setReplyBody('');
    setActivities([]);
    try {
      const res = await fetch(
        `/api/admin/activities?entityType=rfq&entityId=${encodeURIComponent(r.id)}`
      );
      const json = (await res.json()) as { activities?: CrmActivity[] };
      setActivities(json.activities ?? []);
    } catch {
      // ignore
    }
  };

  const updateRfq = async (id: string, patch: Record<string, unknown>) => {
    try {
      const res = await fetch('/api/admin/rfqs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...patch }),
      });
      if (!res.ok) throw new Error('Update failed');
      setRfqs((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
                ...r,
                ...(patch.status ? { status: patch.status as RfqStatus } : {}),
                ...(patch.internalNotes !== undefined
                  ? { internal_notes: String(patch.internalNotes) }
                  : {}),
                ...(patch.assignedTo !== undefined
                  ? { assigned_to: (patch.assignedTo as string | null) }
                  : {}),
                ...(patch.followUpDate !== undefined
                  ? { follow_up_date: (patch.followUpDate as string | null) }
                  : {}),
                ...(patch.archived !== undefined
                  ? { archived: Boolean(patch.archived) }
                  : {}),
              }
            : r
        )
      );
      if (activeRfq?.id === id) {
        setActiveRfq((prev) =>
          prev
            ? {
                ...prev,
                ...(patch.status ? { status: patch.status as RfqStatus } : {}),
                ...(patch.followUpDate !== undefined
                  ? { follow_up_date: (patch.followUpDate as string | null) }
                  : {}),
                ...(patch.archived !== undefined
                  ? { archived: Boolean(patch.archived) }
                  : {}),
              }
            : null
        );
      }
      notify('Enquiry updated.');
    } catch {
      notify('Unable to update enquiry.');
    }
  };

  const deleteRfq = async (id: string) => {
    if (!window.confirm('Permanently delete this enquiry? This action is audit-logged.')) return;
    const res = await fetch(`/api/admin/rfqs?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      notify('Delete blocked', json.error || 'Insufficient permissions');
      return;
    }
    setRfqs((prev) => prev.filter((r) => r.id !== id));
    if (activeRfq?.id === id) setActiveRfq(null);
    notify('Enquiry deleted.');
  };

  const addActivityNote = async () => {
    if (!activeRfq || !noteInput.trim()) return;
    const res = await fetch('/api/admin/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entityType: 'rfq',
        entityId: activeRfq.id,
        customerId: activeRfq.customer_id || null,
        activityType: 'note',
        summary: noteInput.trim(),
      }),
    });
    const json = (await res.json()) as { ok?: boolean; activity?: CrmActivity };
    if (json.ok && json.activity) {
      setActivities((prev) => [json.activity!, ...prev]);
      setNoteInput('');
      notify('Internal note added.');
    }
  };

  const sendDirectEmailReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRfq || !replyBody.trim()) return;
    setBusy(true);
    try {
      const res = await fetch('/api/admin/rfqs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: activeRfq.id,
          to: activeRfq.email,
          subject: replySubject,
          message: replyBody,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; status?: string; error?: string };
      if (json.ok) {
        notify('Email reply sent.', activeRfq.email);
        setReplyBody('');
      } else {
        notify(`Email ${json.status || 'failed'}`, json.error);
      }
    } finally {
      setBusy(false);
    }
  };

  const openSignedAttachment = async (storagePath: string) => {
    const res = await fetch('/api/admin/attachments/signed-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: storagePath }),
    });
    const json = (await res.json()) as { signedUrl?: string; error?: string };
    if (json.signedUrl) {
      window.open(json.signedUrl, '_blank', 'noopener,noreferrer');
    } else {
      notify('Attachment unavailable', json.error);
    }
  };

  const markNotificationRead = async (id?: string, markAll = false) => {
    await fetch('/api/admin/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(markAll ? { markAll: true } : { id }),
    });
    setNotifications((prev) =>
      prev.map((n) => (markAll || n.id === id ? { ...n, is_read: true } : n))
    );
  };

  const retryLog = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/delivery-logs/retry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const json = (await res.json()) as { ok?: boolean; status?: string; error?: string };
      notify(
        json.ok ? 'Notification delivered.' : `Retry result: ${json.status || 'failed'}`,
        json.error
      );
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const runIntegrationTest = async (channel: 'email' | 'whatsapp') => {
    setBusy(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/admin/integrations/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel,
          recipient: channel === 'email' ? testEmailTo : testWaTo,
        }),
      });
      const json = (await res.json()) as { status?: string; error?: string; provider?: string };
      setTestResult(
        `${channel.toUpperCase()} (${json.provider || 'none'}): ${json.status?.toUpperCase()}${
          json.error ? ` — ${json.error}` : ''
        }`
      );
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = (rows: Record<string, unknown>[], filename: string) => {
    if (rows.length === 0) return notify('No rows to export.');
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => csvEscape(r[h])).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportJsonBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings,
      products,
      sections,
      rfqs,
      distributors,
      customers,
      qualityDocs,
      catalogueDocs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sss-coir-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(json.error || 'Failed to save');
      notify('Settings saved & published.');
    } catch (err) {
      notify('Save failed', err instanceof Error ? err.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setBusy(true);
    try {
      const isNew = !editingProduct.id;
      const res = await fetch(
        isNew ? '/api/admin/products' : `/api/admin/products/${editingProduct.id}`,
        {
          method: isNew ? 'POST' : 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editingProduct),
        }
      );
      const json = (await res.json()) as { ok?: boolean; product?: { id: string }; error?: string };
      if (!res.ok) throw new Error(json.error || 'Save failed');
      notify(isNew ? 'Product created.' : 'Product updated.');
      setEditingProduct(null);
      router.refresh();
    } catch (err) {
      notify('Save failed', err instanceof Error ? err.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const handleUploadMedia = async (file: File, folder = 'cms') => {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const json = (await res.json()) as {
        ok?: boolean;
        url?: string;
        path?: string;
        mediaKind?: 'image' | 'video' | 'document';
        error?: string;
      };
      if (!res.ok || !json.url) throw new Error(json.error || 'Upload failed');
      setMedia((prev) => [
        {
          id: `${Date.now()}`,
          file_name: file.name,
          storage_path: json.path || '',
          public_url: json.url!,
          mime_type: file.type,
          size_bytes: file.size,
          folder,
          alt_text: null,
          media_kind: json.mediaKind || 'image',
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      if (editingProduct && json.mediaKind === 'image') {
        setEditingProduct({ ...editingProduct, imageUrl: json.url });
      }
      notify('File uploaded to Supabase Storage.');
    } catch (err) {
      notify('Upload failed', err instanceof Error ? err.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push('/admin/login');
    router.refresh();
  };

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'enquiries', label: 'RFQ Enquiries', icon: Inbox, badge: stats.newCount || undefined },
    { id: 'distributors', label: 'Distributors', icon: Users, badge: stats.distCount || undefined },
    { id: 'crm', label: 'CRM & Pipeline', icon: Globe },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount || undefined },
    { id: 'cms', label: 'Website CMS', icon: Package },
    { id: 'documents', label: 'Media & Docs', icon: FolderOpen },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'settings', label: 'Settings & Security', icon: Settings },
  ];

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      new: 'bg-gold/20 text-gold border-gold/40',
      sent: 'bg-emerald-900/60 text-emerald-200 border-emerald-500/40',
      delivered: 'bg-emerald-900/60 text-emerald-200 border-emerald-500/40',
      converted: 'bg-emerald-900/60 text-emerald-200 border-emerald-500/40',
      approved: 'bg-emerald-900/60 text-emerald-200 border-emerald-500/40',
      failed: 'bg-red-950/70 text-red-200 border-red-400/40',
      rejected: 'bg-red-950/70 text-red-200 border-red-400/40',
      not_configured: 'bg-ivory/10 text-sage border-ivory/20',
    };
    return map[status] || 'bg-obsidian/60 text-ivory/85 border-ivory/20';
  };

  return (
    <div className="flex min-h-screen bg-obsidian text-ivory">
      {/* Collapsible Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex flex-col border-r border-ivory/10 bg-obsidian transition-[width,transform] duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
          collapsed ? 'lg:w-[76px]' : 'lg:w-[252px]',
          mobileNav ? 'w-[252px] translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-20 items-center justify-between border-b border-ivory/10 px-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <BrandMark className="h-8 w-8 shrink-0 text-ivory" accentColor="#D4B478" />
            {!collapsed && (
              <div className="truncate">
                <p className="font-serif text-lg leading-none text-ivory">SSS Coir</p>
                <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.24em] text-gold">
                  {ADMIN_ROLE_LABELS[userRole]}
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="hidden h-7 w-7 items-center justify-center rounded-full border border-ivory/15 text-sage hover:border-gold hover:text-gold lg:flex"
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileNav(false)}
            className="text-sage lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setMobileNav(false);
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors',
                  active
                    ? 'bg-gold text-obsidian font-semibold'
                    : 'text-sage hover:bg-emerald-deep hover:text-ivory'
                )}
              >
                <span className="flex items-center gap-3 overflow-hidden">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && item.badge ? (
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[10px] font-bold',
                      active ? 'bg-obsidian text-gold' : 'bg-gold/20 text-gold'
                    )}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-ivory/10 p-3 space-y-1">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs text-sage hover:bg-emerald-deep hover:text-ivory"
          >
            <ExternalLink className="h-4 w-4 shrink-0" />
            {!collapsed && <span>View Website</span>}
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs text-sage hover:bg-emerald-deep hover:text-gold"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between gap-4 border-b border-ivory/10 bg-obsidian/95 px-6 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNav(true)}
              className="rounded-lg border border-ivory/15 p-2 text-ivory lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-serif text-2xl font-normal text-ivory capitalize">
                {navItems.find((n) => n.id === tab)?.label}
              </h1>
              <p className="text-[10px] uppercase tracking-[0.2em] text-sage">
                {userEmail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              title="Toggle notification chime"
              className={cn(
                'hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors',
                soundEnabled
                  ? 'border-gold text-gold'
                  : 'border-ivory/15 text-sage hover:text-ivory'
              )}
            >
              <Volume2 className="h-4 w-4" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setBellOpen((v) => !v)}
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-ivory/15 text-ivory hover:border-gold hover:text-gold"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold px-1 text-[9px] font-bold text-obsidian">
                    {unreadCount}
                  </span>
                )}
              </button>
              {bellOpen && (
                <div className="absolute right-0 top-12 z-50 w-80 rounded-2xl border border-gold/25 bg-emerald-deep p-3 shadow-luxury-dark">
                  <div className="flex items-center justify-between border-b border-ivory/10 pb-2">
                    <span className="text-xs font-semibold text-gold">
                      Notifications ({unreadCount})
                    </span>
                    <button
                      type="button"
                      onClick={() => markNotificationRead(undefined, true)}
                      className="text-[10px] uppercase tracking-wider text-sage hover:text-ivory"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-sage">No notifications yet.</p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            setBellOpen(false);
                            setTab(n.entity_type === 'distributor' ? 'distributors' : 'enquiries');
                          }}
                          className={cn(
                            'w-full rounded-xl p-2.5 text-left text-xs transition-colors',
                            n.is_read ? 'bg-obsidian/40 text-sage' : 'bg-obsidian text-ivory border border-gold/30'
                          )}
                        >
                          <p className="font-semibold text-gold">{n.title}</p>
                          <p className="mt-0.5 truncate">{n.customer_name} · {n.country}</p>
                          <p className="mt-0.5 font-mono text-[10px] opacity-75">{n.reference_code}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Live Toast */}
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 flex max-w-sm items-start gap-3 rounded-2xl border border-gold/50 bg-emerald-deep px-5 py-3.5 text-ivory shadow-luxury-dark">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            <div>
              <p className="text-xs font-semibold">{toast.title}</p>
              {toast.body && <p className="mt-0.5 text-[11px] text-sage">{toast.body}</p>}
            </div>
          </div>
        )}

        {/* Workspace Body */}
        <main className="flex-1 p-6 lg:p-8 space-y-8">
          {/* 1. DASHBOARD OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Total Enquiries', value: stats.total },
                  { label: 'New Enquiries', value: stats.newCount },
                  { label: "Today's Enquiries", value: stats.today },
                  { label: 'Pending Enquiries', value: stats.pending },
                  { label: 'Quotations Sent', value: stats.quoted },
                  { label: 'Converted Customers', value: stats.converted },
                  { label: 'Distributor Registrations', value: stats.distCount },
                  { label: 'Conversion Rate', value: `${stats.conversionRate}%` },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl border border-ivory/10 bg-emerald-deep/75 p-5"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
                      {kpi.label}
                    </p>
                    <p className="mt-2 font-serif text-4xl font-light text-ivory">
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                <div className="rounded-3xl border border-ivory/10 bg-emerald-deep/65 p-6 lg:col-span-6">
                  <h2 className="font-serif text-xl text-ivory">Monthly Enquiry Trend</h2>
                  <p className="text-xs text-sage">Last 6 months · Live PostgreSQL data</p>
                  <div className="mt-4">
                    <MonthlyTrendChart data={stats.monthlyTrend} />
                  </div>
                </div>
                <div className="rounded-3xl border border-ivory/10 bg-emerald-deep/65 p-6 lg:col-span-3">
                  <h2 className="font-serif text-xl text-ivory">By Country</h2>
                  <div className="mt-5">
                    <HorizontalBarList items={stats.byCountry} emptyLabel="No enquiries yet." />
                  </div>
                </div>
                <div className="rounded-3xl border border-ivory/10 bg-emerald-deep/65 p-6 lg:col-span-3">
                  <h2 className="font-serif text-xl text-ivory">Requested Products</h2>
                  <div className="mt-5">
                    <HorizontalBarList items={stats.byProduct} emptyLabel="No requests yet." />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. RFQ ENQUIRIES */}
          {tab === 'enquiries' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-ivory/10 bg-emerald-deep/70 p-4">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sage" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search company, customer, email, or reference..."
                    className="w-full rounded-xl border border-ivory/15 bg-obsidian py-2 pl-9 pr-3 text-xs text-ivory placeholder:text-sage/50 focus:border-gold focus:outline-none"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-ivory/15 bg-obsidian px-3 py-2 text-xs text-ivory"
                >
                  <option value="all">All Statuses</option>
                  {Object.entries(RFQ_STATUS_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                <select
                  value={countryFilter}
                  onChange={(e) => setCountryFilter(e.target.value)}
                  className="rounded-xl border border-ivory/15 bg-obsidian px-3 py-2 text-xs text-ivory"
                >
                  <option value="all">All Countries</option>
                  {countries.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <label className="inline-flex items-center gap-2 text-xs text-sage">
                  <input
                    type="checkbox"
                    checked={showArchived}
                    onChange={(e) => setShowArchived(e.target.checked)}
                    className="accent-gold"
                  />
                  <span>Archived</span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    exportCsv(
                      filteredRfqs.map((r) => ({
                        reference: r.reference_code,
                        date: r.created_at,
                        status: r.status,
                        company: r.company_name,
                        contact: r.contact_name,
                        email: r.email,
                        phone: r.phone || '',
                        country: r.country,
                        port: r.destination_port || '',
                        products: (r.products_of_interest || []).join('; '),
                        quantity: `${r.quantity || ''} ${r.unit || ''}`.trim(),
                        incoterms: r.incoterms || '',
                      })),
                      `sss-coir-enquiries-${new Date().toISOString().slice(0, 10)}.csv`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 px-4 py-2 text-xs font-semibold text-gold hover:bg-gold hover:text-obsidian"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>CSV</span>
                </button>
              </div>

              <div className="overflow-x-auto rounded-3xl border border-ivory/10 bg-emerald-deep/65">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead className="border-b border-ivory/10 text-[10px] uppercase tracking-[0.2em] text-gold">
                    <tr>
                      <th className="px-5 py-4">Reference</th>
                      <th className="px-5 py-4">Company &amp; Contact</th>
                      <th className="px-5 py-4">Country</th>
                      <th className="px-5 py-4">Products</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ivory/10">
                    {filteredRfqs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-sage">
                          No enquiries match your filters.
                        </td>
                      </tr>
                    ) : (
                      filteredRfqs.map((r) => (
                        <tr
                          key={r.id}
                          onClick={() => openRfqDetail(r)}
                          className="cursor-pointer transition-colors hover:bg-obsidian/50"
                        >
                          <td className="px-5 py-4 font-mono text-gold">{r.reference_code}</td>
                          <td className="px-5 py-4">
                            <p className="font-semibold text-ivory">{r.company_name}</p>
                            <p className="text-sage">{r.contact_name} · {r.email}</p>
                          </td>
                          <td className="px-5 py-4 text-ivory/85">{r.country}</td>
                          <td className="px-5 py-4 max-w-[200px] truncate text-sage">
                            {(r.products_of_interest || []).join(', ')}
                          </td>
                          <td className="px-5 py-4">
                            <span className={cn('rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase', statusBadge(r.status))}>
                              {RFQ_STATUS_LABELS[r.status] || r.status}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-sage">
                            {new Date(r.created_at).toLocaleDateString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. DISTRIBUTORS */}
          {tab === 'distributors' && (
            <div className="space-y-4">
              {distributors.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-ivory/15 py-16 text-center text-sm text-sage">
                  No distributor registrations yet.
                </div>
              ) : (
                distributors.map((d) => (
                  <div key={d.id} className="rounded-3xl border border-ivory/10 bg-emerald-deep/70 p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <span className="font-mono text-xs text-gold">{d.reference_code}</span>
                        <h3 className="mt-1 font-serif text-2xl text-ivory">{d.company_name}</h3>
                        <p className="text-xs text-sage">
                          {d.contact_name} · {d.email} · {d.country}
                          {d.region_territory ? ` · ${d.region_territory}` : ''}
                        </p>
                      </div>
                      <select
                        value={d.status}
                        onChange={async (e) => {
                          const status = e.target.value as DistributorStatus;
                          await fetch('/api/admin/distributors', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ id: d.id, status }),
                          });
                          setDistributors((prev) =>
                            prev.map((x) => (x.id === d.id ? { ...x, status } : x))
                          );
                          notify('Distributor status updated.');
                        }}
                        className="rounded-full border border-gold/40 bg-obsidian px-4 py-1.5 text-xs font-semibold text-gold"
                      >
                        {Object.entries(DISTRIBUTOR_STATUS_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-wrap gap-4 text-xs text-sage">
                      <span><strong>Products:</strong> {(d.products_of_interest || []).join(', ')}</span>
                      {d.annual_volume_estimate && <span><strong>Volume:</strong> {d.annual_volume_estimate}</span>}
                      {d.business_type && <span><strong>Type:</strong> {d.business_type}</span>}
                    </div>
                    {d.documents && d.documents.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {d.documents.map((doc) => (
                          <button
                            key={doc.path}
                            type="button"
                            onClick={() => openSignedAttachment(doc.path)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-ivory/20 bg-obsidian px-3 py-1 text-[11px] text-gold hover:border-gold"
                          >
                            <Paperclip className="h-3 w-3" />
                            <span>{doc.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <a
                        href={formatWhatsAppHref(
                          d.phone || settings.whatsapp,
                          `Hello ${d.contact_name}, regarding your SSS Coir distributor registration ${d.reference_code}.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-1.5 text-[11px] font-semibold text-obsidian"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Open WhatsApp</span>
                      </a>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 4. CRM & PIPELINE */}
          {tab === 'crm' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div className="inline-flex rounded-full border border-ivory/15 bg-emerald-deep p-1">
                  {(['table', 'kanban'] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setCrmView(v)}
                      className={cn(
                        'rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wider',
                        crmView === v ? 'bg-gold text-obsidian' : 'text-sage'
                      )}
                    >
                      {v}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    exportCsv(
                      customers.map((c) => ({
                        company: c.company_name,
                        contact: c.contact_name,
                        email: c.email,
                        country: c.country,
                        status: c.status,
                        enquiries: c.total_enquiries,
                      })),
                      `sss-coir-customers.csv`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 px-4 py-2 text-xs text-gold"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>

              {crmView === 'table' ? (
                <div className="overflow-x-auto rounded-3xl border border-ivory/10 bg-emerald-deep/65">
                  <table className="w-full min-w-[680px] text-left text-xs">
                    <thead className="border-b border-ivory/10 text-[10px] uppercase tracking-[0.2em] text-gold">
                      <tr>
                        <th className="px-5 py-4">Company</th>
                        <th className="px-5 py-4">Contact</th>
                        <th className="px-5 py-4">Country</th>
                        <th className="px-5 py-4">Enquiries</th>
                        <th className="px-5 py-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ivory/10">
                      {customers.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-12 text-center text-sage">No customers yet.</td>
                        </tr>
                      ) : (
                        customers.map((c) => (
                          <tr key={c.id}>
                            <td className="px-5 py-4 font-semibold text-ivory">{c.company_name}</td>
                            <td className="px-5 py-4 text-sage">{c.contact_name} · {c.email}</td>
                            <td className="px-5 py-4">{c.country}</td>
                            <td className="px-5 py-4 font-mono text-gold">{c.total_enquiries}</td>
                            <td className="px-5 py-4">
                              <select
                                value={c.status}
                                onChange={async (e) => {
                                  const status = e.target.value as CustomerStatus;
                                  await fetch('/api/admin/customers', {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ id: c.id, status }),
                                  });
                                  setCustomers((prev) =>
                                    prev.map((x) => (x.id === c.id ? { ...x, status } : x))
                                  );
                                }}
                                className="rounded-full border border-ivory/20 bg-obsidian px-3 py-1 text-[11px] text-ivory"
                              >
                                <option value="lead">Lead</option>
                                <option value="active">Active</option>
                                <option value="negotiation">Negotiation</option>
                                <option value="customer">Customer</option>
                                <option value="inactive">Inactive</option>
                              </select>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-4">
                  {(['lead', 'active', 'negotiation', 'customer'] as CustomerStatus[]).map((col) => {
                    const items = customers.filter((c) => c.status === col);
                    return (
                      <div key={col} className="rounded-2xl border border-ivory/10 bg-emerald-deep/65 p-4 space-y-3">
                        <div className="flex items-center justify-between border-b border-ivory/10 pb-2">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
                            {col}
                          </span>
                          <span className="font-mono text-xs text-sage">{items.length}</span>
                        </div>
                        {items.map((c) => (
                          <div key={c.id} className="rounded-xl border border-ivory/10 bg-obsidian/80 p-3 text-xs">
                            <p className="font-semibold text-ivory">{c.company_name}</p>
                            <p className="mt-0.5 text-sage">{c.contact_name} · {c.country}</p>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 5. NOTIFICATIONS & OUTBOX */}
          {tab === 'notifications' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-serif text-2xl text-ivory">Delivery Outbox Logs</h2>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof Notification !== 'undefined') Notification.requestPermission();
                  }}
                  className="rounded-full border border-gold/40 px-4 py-2 text-xs text-gold hover:bg-gold hover:text-obsidian"
                >
                  Enable Browser Push Alerts
                </button>
              </div>
              <div className="overflow-x-auto rounded-3xl border border-ivory/10 bg-emerald-deep/65">
                <table className="w-full min-w-[740px] text-left text-xs">
                  <thead className="border-b border-ivory/10 text-[10px] uppercase tracking-[0.2em] text-gold">
                    <tr>
                      <th className="px-5 py-4">Channel</th>
                      <th className="px-5 py-4">Reference</th>
                      <th className="px-5 py-4">Recipient</th>
                      <th className="px-5 py-4">Provider</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ivory/10">
                    {deliveryLogs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-sage">No delivery logs yet.</td>
                      </tr>
                    ) : (
                      deliveryLogs.map((l) => (
                        <tr key={l.id}>
                          <td className="px-5 py-3.5 uppercase text-ivory">{l.channel}</td>
                          <td className="px-5 py-3.5 font-mono text-gold">{l.reference_code}</td>
                          <td className="px-5 py-3.5 text-sage">{l.recipient}</td>
                          <td className="px-5 py-3.5 text-sage">{l.provider}</td>
                          <td className="px-5 py-3.5">
                            <span className={cn('rounded-full border px-2.5 py-0.5 text-[10px] uppercase', statusBadge(l.status))}>
                              {l.status.replace('_', ' ')}
                            </span>
                            {l.last_error && (
                              <p className="mt-1 max-w-[200px] truncate text-[10px] text-red-300" title={l.last_error}>
                                {l.last_error}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            {(l.status === 'failed' || l.status === 'pending') && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => retryLog(l.id)}
                                className="inline-flex items-center gap-1 rounded-full border border-gold/40 px-3 py-1 text-[10px] font-semibold text-gold hover:bg-gold hover:text-obsidian"
                              >
                                <RefreshCw className="h-3 w-3" />
                                <span>Retry</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. WEBSITE CMS */}
          {tab === 'cms' && (
            <div className="space-y-6">
              <div className="inline-flex rounded-full border border-ivory/15 bg-emerald-deep p-1">
                {(['settings', 'products', 'sections'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setCmsSubTab(s)}
                    className={cn(
                      'rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wider',
                      cmsSubTab === s ? 'bg-gold text-obsidian' : 'text-sage'
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>

              {cmsSubTab === 'settings' && (
                <form onSubmit={saveSettings} className="rounded-3xl border border-ivory/10 bg-emerald-deep/70 p-7 space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    {[
                      { key: 'companyName', label: 'Company Name' },
                      { key: 'brandName', label: 'Brand Name' },
                      { key: 'email', label: 'Email' },
                      { key: 'whatsapp', label: 'WhatsApp' },
                      { key: 'location', label: 'Location' },
                      { key: 'domain', label: 'Website URL' },
                    ].map((f) => (
                      <label key={f.key} className="block">
                        <span className="text-[10px] font-semibold uppercase tracking-widest text-gold">
                          {f.label}
                        </span>
                        <input
                          value={String((settings as unknown as Record<string, unknown>)[f.key] || '')}
                          onChange={(e) => setSettings({ ...settings, [f.key]: e.target.value })}
                          className="mt-1.5 w-full rounded-xl border border-ivory/15 bg-obsidian px-4 py-2.5 text-sm text-ivory"
                        />
                      </label>
                    ))}
                  </div>
                  <label className="block">
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-gold">
                      Hero Headline (EN)
                    </span>
                    <input
                      value={settings.heroHeadline.en}
                      onChange={(e) =>
                        setSettings({ ...settings, heroHeadline: { ...settings.heroHeadline, en: e.target.value } })
                      }
                      className="mt-1.5 w-full rounded-xl border border-ivory/15 bg-obsidian px-4 py-2.5 text-sm text-ivory"
                    />
                  </label>
                  <button type="submit" disabled={busy} className="btn-gold">
                    <Save className="h-4 w-4" />
                    <span>Save Site Settings</span>
                  </button>
                </form>
              )}

              {cmsSubTab === 'products' && (
                <div className="space-y-5">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingProduct({
                        id: '',
                        slug: '',
                        categorySlug: categories[0]?.slug || 'coco-peat',
                        name: { en: '' },
                        shortSummary: { en: '' },
                        description: { en: '' },
                        imageUrl: '/images/product-coco-peat.svg',
                        gallery: [],
                        specifications: [],
                        packagingOptions: [],
                        applications: [],
                        isFeatured: false,
                        isPublished: true,
                        draftStatus: 'published',
                        sortOrder: products.length + 1,
                      })
                    }
                    className="btn-gold"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Product</span>
                  </button>

                  {editingProduct && (
                    <form onSubmit={saveProduct} className="rounded-3xl border border-gold/40 bg-emerald-deep p-6 space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <input
                          required
                          placeholder="Product Name (EN)"
                          value={editingProduct.name.en}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, name: { ...editingProduct.name, en: e.target.value } })
                          }
                          className="rounded-xl border border-ivory/15 bg-obsidian px-4 py-2.5 text-sm text-ivory"
                        />
                        <input
                          required
                          placeholder="slug-format"
                          value={editingProduct.slug}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })
                          }
                          className="rounded-xl border border-ivory/15 bg-obsidian px-4 py-2.5 text-sm text-ivory"
                        />
                      </div>
                      <div className="flex gap-2">
                        <input
                          required
                          value={editingProduct.imageUrl}
                          onChange={(e) => setEditingProduct({ ...editingProduct, imageUrl: e.target.value })}
                          className="flex-1 rounded-xl border border-ivory/15 bg-obsidian px-4 py-2.5 text-sm text-ivory"
                        />
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gold/40 px-4 py-2 text-xs text-gold">
                          <Upload className="h-4 w-4" />
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => e.target.files?.[0] && handleUploadMedia(e.target.files[0], 'products')}
                          />
                        </label>
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Short summary (EN)"
                        value={editingProduct.shortSummary.en}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, shortSummary: { ...editingProduct.shortSummary, en: e.target.value } })
                        }
                        className="w-full rounded-xl border border-ivory/15 bg-obsidian px-4 py-2.5 text-sm text-ivory"
                      />
                      <div className="flex gap-3">
                        <button type="submit" disabled={busy} className="btn-gold">
                          <Save className="h-4 w-4" />
                          <span>Save Product</span>
                        </button>
                        <button type="button" onClick={() => setEditingProduct(null)} className="btn-outline-light">
                          <span>Cancel</span>
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="grid gap-4 md:grid-cols-2">
                    {products.map((p) => (
                      <div key={p.id} className="flex items-center gap-4 rounded-2xl border border-ivory/10 bg-emerald-deep/70 p-4">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.imageUrl} alt={p.name.en} className="h-16 w-20 rounded-xl object-cover" />
                        <div className="flex-1 min-w-0">
                          <p className="truncate font-serif text-lg text-ivory">{p.name.en}</p>
                          <p className="text-xs text-sage">{p.categorySlug}</p>
                          <button
                            type="button"
                            onClick={() => setEditingProduct(p)}
                            className="mt-1 text-xs font-semibold text-gold hover:underline"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {cmsSubTab === 'sections' && (
                <div className="space-y-4">
                  {sections.map((sec) => (
                    <div key={sec.id} className="rounded-3xl border border-ivory/10 bg-emerald-deep/70 p-5 space-y-3">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-gold">
                        {sec.pageSlug} · {sec.sectionKey}
                      </p>
                      <input
                        value={sec.heading.en}
                        onChange={(e) =>
                          setSections((prev) =>
                            prev.map((s) => (s.id === sec.id ? { ...s, heading: { ...s.heading, en: e.target.value } } : s))
                          )
                        }
                        className="w-full rounded-xl border border-ivory/15 bg-obsidian px-4 py-2 text-sm text-ivory"
                      />
                      <textarea
                        rows={2}
                        value={sec.body.en}
                        onChange={(e) =>
                          setSections((prev) =>
                            prev.map((s) => (s.id === sec.id ? { ...s, body: { ...s.body, en: e.target.value } } : s))
                          )
                        }
                        className="w-full rounded-xl border border-ivory/15 bg-obsidian px-4 py-2 text-sm text-ivory"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 7. MEDIA & DOCUMENTS */}
          {tab === 'documents' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-serif text-2xl text-ivory">Media Library &amp; PDF Documents</h2>
                <label className="btn-gold cursor-pointer">
                  <Upload className="h-4 w-4" />
                  <span>Upload Image / Video / PDF</span>
                  <input
                    type="file"
                    accept="image/*,video/mp4,.pdf"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && handleUploadMedia(e.target.files[0], 'library')}
                  />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {media.length === 0 ? (
                  <p className="col-span-full py-12 text-center text-sm text-sage">
                    No media uploaded to Supabase Storage yet.
                  </p>
                ) : (
                  media.map((m) => (
                    <div key={m.id} className="overflow-hidden rounded-2xl border border-ivory/10 bg-emerald-deep/70">
                      <div className="flex h-32 items-center justify-center bg-obsidian">
                        {m.media_kind === 'image' ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={m.public_url} alt={m.file_name} className="h-full w-full object-cover" />
                        ) : (
                          <FileText className="h-8 w-8 text-gold" />
                        )}
                      </div>
                      <div className="p-3 text-xs">
                        <p className="truncate text-ivory">{m.file_name}</p>
                        <p className="text-[10px] uppercase text-sage">{m.media_kind}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-ivory/10 bg-emerald-deep/65 p-5">
                  <h3 className="font-serif text-xl text-ivory">Quality Documents ({qualityDocs.length})</h3>
                  {qualityDocs.map((d) => (
                    <p key={d.id} className="mt-2 text-xs text-sage">{d.title.en} · {d.status}</p>
                  ))}
                </div>
                <div className="rounded-2xl border border-ivory/10 bg-emerald-deep/65 p-5">
                  <h3 className="font-serif text-xl text-ivory">Catalogue PDFs ({catalogueDocs.length})</h3>
                  {catalogueDocs.map((d) => (
                    <p key={d.id} className="mt-2 text-xs text-sage">{d.title.en} · {d.status}</p>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 8. REPORTS */}
          {tab === 'reports' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs text-sage">All figures calculated directly from live PostgreSQL records.</p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      exportCsv(
                        stats.byCountry.map((c) => ({ country: c.label, enquiries: c.count })),
                        'sss-coir-country-report.csv'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 px-4 py-2 text-xs text-gold"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export CSV</span>
                  </button>
                  <Link
                    href="/admin/reports/print"
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-obsidian"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print / PDF</span>
                  </Link>
                </div>
              </div>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-3xl border border-ivory/10 bg-emerald-deep/65 p-6">
                  <h3 className="font-serif text-xl text-ivory">Country-wise Enquiries</h3>
                  <div className="mt-4">
                    <HorizontalBarList items={stats.byCountry} emptyLabel="No enquiries recorded." />
                  </div>
                </div>
                <div className="rounded-3xl border border-ivory/10 bg-emerald-deep/65 p-6">
                  <h3 className="font-serif text-xl text-ivory">Product-wise Enquiries</h3>
                  <div className="mt-4">
                    <HorizontalBarList items={stats.byProduct} emptyLabel="No product requests recorded." />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 9. SETTINGS, INTEGRATIONS, RBAC & AUDIT */}
          {tab === 'settings' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { name: 'Supabase PostgreSQL', ok: integrations.supabaseConfigured, detail: integrations.supabaseConfigured ? 'Connected' : 'Not Configured' },
                  { name: 'Email (Resend / SMTP)', ok: integrations.emailConfigured, detail: integrations.emailConfigured ? integrations.emailProvider.toUpperCase() : 'Not Configured' },
                  { name: 'Meta WhatsApp Cloud API', ok: integrations.whatsappConfigured, detail: integrations.whatsappConfigured ? `Active (${integrations.whatsappRecipient})` : 'Not Configured' },
                  { name: 'Turnstile Spam Guard', ok: integrations.turnstileConfigured, detail: integrations.turnstileConfigured ? 'Active' : 'Optional / Not Set' },
                ].map((s) => (
                  <div key={s.name} className="rounded-2xl border border-ivory/10 bg-emerald-deep/75 p-5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">{s.name}</p>
                    <p className={cn('mt-2 font-serif text-xl', s.ok ? 'text-emerald-300' : 'text-sage')}>
                      {s.detail}
                    </p>
                  </div>
                ))}
              </div>

              {/* Integration Test Actions */}
              <div className="rounded-3xl border border-ivory/10 bg-emerald-deep/70 p-6 space-y-4">
                <h3 className="font-serif text-xl text-ivory">Live Integration Tests</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="flex gap-2">
                    <input
                      value={testEmailTo}
                      onChange={(e) => setTestEmailTo(e.target.value)}
                      className="flex-1 rounded-xl border border-ivory/15 bg-obsidian px-3 py-2 text-xs text-ivory"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runIntegrationTest('email')}
                      className="rounded-full bg-gold px-4 py-2 text-xs font-semibold text-obsidian"
                    >
                      Test Email
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={testWaTo}
                      onChange={(e) => setTestWaTo(e.target.value)}
                      className="flex-1 rounded-xl border border-ivory/15 bg-obsidian px-3 py-2 text-xs text-ivory"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runIntegrationTest('whatsapp')}
                      className="rounded-full border border-gold/50 px-4 py-2 text-xs font-semibold text-gold"
                    >
                      Test WhatsApp
                    </button>
                  </div>
                </div>
                {testResult && (
                  <p className="rounded-xl border border-gold/30 bg-obsidian px-4 py-2.5 font-mono text-xs text-gold">
                    {testResult}
                  </p>
                )}
              </div>

              {/* Admin Users RBAC + Backup */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-3xl border border-ivory/10 bg-emerald-deep/70 p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-2 font-serif text-xl text-ivory">
                      <Shield className="h-5 w-5 text-gold" />
                      <span>Admin Accounts</span>
                    </h3>
                  </div>
                  {users.length === 0 ? (
                    <p className="text-xs text-sage">
                      Signed in via bootstrap env allowlist. Add rows in <code>public.admin_profiles</code> to manage multiple roles.
                    </p>
                  ) : (
                    users.map((u) => (
                      <div key={u.id} className="flex items-center justify-between gap-3 rounded-xl bg-obsidian/70 px-4 py-3 text-xs">
                        <div>
                          <p className="text-ivory">{u.email}</p>
                          <p className="text-sage">{u.full_name || 'Admin'}</p>
                        </div>
                        <select
                          disabled={userRole !== 'super_admin'}
                          value={u.role}
                          onChange={async (e) => {
                            const role = e.target.value as AdminRole;
                            const res = await fetch('/api/admin/users', {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ id: u.id, role }),
                            });
                            if (res.ok) {
                              setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, role } : x)));
                              notify('Role updated.');
                            }
                          }}
                          className="rounded-full border border-ivory/20 bg-obsidian px-3 py-1 text-[11px] text-gold"
                        >
                          {Object.entries(ADMIN_ROLE_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                          ))}
                        </select>
                      </div>
                    ))
                  )}
                </div>

                <div className="rounded-3xl border border-ivory/10 bg-emerald-deep/70 p-6 space-y-4">
                  <h3 className="font-serif text-xl text-ivory">Data Export &amp; Audit Trail</h3>
                  <button
                    type="button"
                    onClick={exportJsonBackup}
                    className="inline-flex items-center gap-2 rounded-full border border-gold/40 px-5 py-2.5 text-xs font-semibold text-gold hover:bg-gold hover:text-obsidian"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download Full JSON Backup</span>
                  </button>
                  <div className="max-h-48 space-y-2 overflow-y-auto pt-2 text-[11px] text-sage">
                    {auditLogs.slice(0, 12).map((a) => (
                      <div key={a.id} className="border-b border-ivory/10 pb-1.5">
                        <span className="text-gold">{a.action}</span> · {a.actor_email || 'system'} ·{' '}
                        {new Date(a.created_at).toLocaleString()}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Enquiry Full Detail Slide-Over */}
      {activeRfq && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-gold/25 bg-obsidian p-6 text-ivory shadow-luxury-dark sm:p-8 space-y-6">
            <div className="flex items-start justify-between border-b border-ivory/10 pb-4">
              <div>
                <span className="font-mono text-xs text-gold">{activeRfq.reference_code}</span>
                <h2 className="mt-1 font-serif text-3xl text-ivory">{activeRfq.company_name}</h2>
                <p className="text-xs text-sage">
                  {activeRfq.contact_name} · {activeRfq.email} · {activeRfq.country}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveRfq(null)}
                className="rounded-full border border-ivory/20 p-2 text-sage hover:text-ivory"
                aria-label="Close detail"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Quick Controls */}
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={activeRfq.status}
                onChange={(e) => updateRfq(activeRfq.id, { status: e.target.value })}
                className="rounded-full border border-gold/40 bg-emerald-deep px-4 py-2 text-xs font-semibold text-gold"
              >
                {Object.entries(RFQ_STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
              <input
                type="date"
                value={activeRfq.follow_up_date || ''}
                onChange={(e) => updateRfq(activeRfq.id, { followUpDate: e.target.value || null })}
                className="rounded-full border border-ivory/20 bg-emerald-deep px-4 py-2 text-xs text-ivory"
              />
              <a
                href={formatWhatsAppHref(
                  activeRfq.phone || settings.whatsapp,
                  `Hello ${activeRfq.contact_name}, regarding SSS Coir enquiry ${activeRfq.reference_code}.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-obsidian"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </a>
              <Link
                href={`/admin/enquiries/${activeRfq.id}/print`}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-full border border-ivory/20 px-4 py-2 text-xs text-ivory"
              >
                <Printer className="h-3.5 w-3.5 text-gold" />
                <span>PDF</span>
              </Link>
              <button
                type="button"
                onClick={() => updateRfq(activeRfq.id, { archived: !activeRfq.archived })}
                className="rounded-full border border-ivory/20 px-4 py-2 text-xs text-sage"
              >
                {activeRfq.archived ? 'Restore' : 'Archive'}
              </button>
              {(userRole === 'super_admin' || userRole === 'admin') && (
                <button
                  type="button"
                  onClick={() => deleteRfq(activeRfq.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-red-400/40 px-4 py-2 text-xs text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              )}
            </div>

            {/* Key Specs */}
            <div className="grid gap-3 rounded-2xl border border-ivory/10 bg-emerald-deep/65 p-5 text-xs sm:grid-cols-2">
              <p><strong>Port:</strong> {activeRfq.destination_port || '—'}</p>
              <p><strong>Incoterms:</strong> {activeRfq.incoterms || '—'}</p>
              <p><strong>Quantity:</strong> {[activeRfq.quantity, activeRfq.unit].filter(Boolean).join(' ') || '—'}</p>
              <p><strong>Sample:</strong> {activeRfq.sample_requested ? 'Yes' : 'No'}</p>
              <p className="sm:col-span-2"><strong>Products:</strong> {(activeRfq.products_of_interest || []).join(', ')}</p>
              {activeRfq.specification_notes && <p className="sm:col-span-2"><strong>Specs:</strong> {activeRfq.specification_notes}</p>}
              {activeRfq.message && <p className="sm:col-span-2"><strong>Message:</strong> {activeRfq.message}</p>}
            </div>

            {/* Private Attachments */}
            {activeRfq.attachments && activeRfq.attachments.length > 0 && (
              <div className="space-y-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
                  Private Attachments (Signed Download URL)
                </p>
                <div className="flex flex-wrap gap-2">
                  {activeRfq.attachments.map((att) => (
                    <button
                      key={att.path}
                      type="button"
                      onClick={() => openSignedAttachment(att.path)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 px-3.5 py-1.5 text-xs text-gold hover:bg-gold hover:text-obsidian"
                    >
                      <Paperclip className="h-3.5 w-3.5" />
                      <span>{att.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Direct Email Reply */}
            <form onSubmit={sendDirectEmailReply} className="space-y-3 rounded-2xl border border-ivory/10 bg-emerald-deep/60 p-5">
              <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
                <Mail className="h-3.5 w-3.5" />
                <span>Send Email Reply</span>
              </p>
              <input
                value={replySubject}
                onChange={(e) => setReplySubject(e.target.value)}
                className="w-full rounded-xl border border-ivory/15 bg-obsidian px-3 py-2 text-xs text-ivory"
              />
              <textarea
                rows={3}
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                placeholder="Write your quotation or follow-up message..."
                className="w-full rounded-xl border border-ivory/15 bg-obsidian px-3 py-2 text-xs text-ivory"
              />
              <button type="submit" disabled={busy} className="btn-gold !py-2 !px-5 !text-[11px]">
                <span>Send Reply</span>
              </button>
            </form>

            {/* Activity History + Add Note */}
            <div className="space-y-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
                Activity History &amp; Internal Notes
              </p>
              <div className="flex gap-2">
                <input
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add an internal note..."
                  className="flex-1 rounded-xl border border-ivory/15 bg-emerald-deep px-3 py-2 text-xs text-ivory"
                />
                <button
                  type="button"
                  onClick={addActivityNote}
                  className="rounded-xl bg-gold px-4 py-2 text-xs font-semibold text-obsidian"
                >
                  Add
                </button>
              </div>
              <div className="space-y-2">
                {activities.map((a) => (
                  <div key={a.id} className="rounded-xl border border-ivory/10 bg-emerald-deep/45 p-3 text-xs">
                    <p className="text-ivory">{a.summary}</p>
                    <p className="mt-1 text-[10px] text-sage">
                      {a.actor_email || 'System'} · {new Date(a.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
