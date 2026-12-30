'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Inbox,
  LogOut,
  Package,
  Plus,
  Save,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { csvEscape, cn } from '@/lib/utils';
import type {
  PageSection,
  ProductCategory,
  ProductItem,
  RfqInquiry,
  RfqStatus,
  SiteSettings,
} from '@/lib/types/cms';

type Tab = 'settings' | 'products' | 'sections' | 'rfqs';

export function AdminDashboardClient({
  userEmail,
  initialSettings,
  initialProducts,
  categories,
  initialSections,
  initialRfqs,
}: {
  userEmail: string;
  initialSettings: SiteSettings;
  initialProducts: ProductItem[];
  categories: ProductCategory[];
  initialSections: PageSection[];
  initialRfqs: RfqInquiry[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('settings');
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  // --- Site Settings state ---
  const [settings, setSettings] = useState(initialSettings);

  // --- Products state ---
  const [products, setProducts] = useState(initialProducts);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);

  // --- Sections state ---
  const [sections, setSections] = useState(initialSections);

  // --- RFQs state ---
  const [rfqs, setRfqs] = useState(initialRfqs);

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push('/admin/login');
    router.refresh();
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
      if (!res.ok) throw new Error(json.error || 'Failed to save settings');
      notify('Site settings saved & published.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  const startNewProduct = () => {
    setEditingProduct({
      id: '',
      slug: '',
      categorySlug: categories[0]?.slug || 'coco-peat',
      name: { en: '' },
      shortSummary: { en: '' },
      description: { en: '' },
      imageUrl: '/images/product-coco-peat.svg',
      gallery: [],
      specifications: [{ label: 'Format', value: 'Confirmed per order' }],
      packagingOptions: ['Palletised export packing'],
      applications: ['Commercial horticulture'],
      isFeatured: false,
      isPublished: true,
      sortOrder: products.length + 1,
    });
  };

  const handleUploadImage = async (file: File) => {
    if (!editingProduct) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const json = (await res.json()) as { ok?: boolean; url?: string; error?: string };
      if (!res.ok || !json.url) throw new Error(json.error || 'Upload failed');
      setEditingProduct({ ...editingProduct, imageUrl: json.url });
      notify('Image uploaded to Supabase Storage.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed');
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
        isNew
          ? '/api/admin/products'
          : `/api/admin/products/${editingProduct.id}`,
        {
          method: isNew ? 'POST' : 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editingProduct),
        }
      );
      const json = (await res.json()) as {
        ok?: boolean;
        product?: Record<string, unknown>;
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || 'Failed to save product');
      notify(isNew ? 'Product created.' : 'Product updated.');
      setEditingProduct(null);
      router.refresh();
      if (isNew && json.product) {
        setProducts((prev) => [
          ...prev,
          { ...editingProduct, id: String(json.product!.id) },
        ]);
      } else {
        setProducts((prev) =>
          prev.map((p) => (p.id === editingProduct.id ? editingProduct : p))
        );
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Product save failed');
    } finally {
      setBusy(false);
    }
  };

  const deleteProduct = async (id: string) => {
    if (!window.confirm('Delete this product from the CMS?')) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      setProducts((prev) => prev.filter((p) => p.id !== id));
      notify('Product removed.');
    } catch {
      notify('Unable to delete product.');
    } finally {
      setBusy(false);
    }
  };

  const saveSection = async (sec: PageSection) => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/sections', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageSlug: sec.pageSlug,
          sectionKey: sec.sectionKey,
          eyebrow: sec.eyebrow,
          heading: sec.heading,
          body: sec.body,
        }),
      });
      if (!res.ok) throw new Error('Save failed');
      notify(`Saved ${sec.pageSlug} / ${sec.sectionKey}.`);
    } catch {
      notify('Unable to save section.');
    } finally {
      setBusy(false);
    }
  };

  const updateRfqStatus = async (id: string, status: RfqStatus) => {
    try {
      const res = await fetch('/api/admin/rfqs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) throw new Error('Update failed');
      setRfqs((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      notify('RFQ status updated.');
    } catch {
      notify('Unable to update status.');
    }
  };

  const exportRfqsCsv = () => {
    const header = [
      'Reference',
      'Date',
      'Status',
      'Company',
      'Contact',
      'Email',
      'Phone',
      'Country',
      'Port',
      'Products',
      'Quantity',
      'Unit',
      'Incoterms',
      'Sample',
      'Message',
    ];
    const rows = rfqs.map((r) =>
      [
        r.reference_code,
        r.created_at,
        r.status,
        r.company_name,
        r.contact_name,
        r.email,
        r.phone || '',
        r.country,
        r.destination_port || '',
        r.products_of_interest,
        r.quantity || '',
        r.unit || '',
        r.incoterms || '',
        r.sample_requested ? 'Yes' : 'No',
        r.message || '',
      ]
        .map(csvEscape)
        .join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sss-coir-rfqs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const navItems: { id: Tab; label: string; icon: typeof Settings; count?: number }[] = [
    { id: 'settings', label: 'Site & Hero Settings', icon: Settings },
    { id: 'products', label: 'Products Catalog', icon: Package, count: products.length },
    { id: 'sections', label: 'Page Copy Sections', icon: FileText, count: sections.length },
    { id: 'rfqs', label: 'RFQ Inbox', icon: Inbox, count: rfqs.length },
  ];

  return (
    <div className="min-h-screen bg-ivory">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-forest/10 bg-forest-900 text-ivory">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <BrandMark className="h-8 w-8 text-ivory" accentColor="#C4A46B" />
            <div>
              <p className="font-serif text-lg leading-none">SSS Coir CMS</p>
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-gold">
                {userEmail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full border border-ivory/25 px-4 py-2 text-xs font-medium hover:border-gold hover:text-gold"
            >
              <span>View Site</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full bg-ivory/10 px-4 py-2 text-xs font-medium hover:bg-ivory/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-full bg-forest px-5 py-3 text-xs font-semibold text-ivory shadow-editorial-lg">
          <CheckCircle2 className="h-4 w-4 text-gold" />
          <span>{toast}</span>
        </div>
      )}

      <div className="mx-auto grid max-w-[1440px] gap-8 px-6 py-10 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  'flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left text-sm font-medium transition-all',
                  tab === item.id
                    ? 'bg-forest text-ivory shadow-sm'
                    : 'bg-ivory-50 text-forest/75 hover:bg-white hover:text-forest border border-forest/10'
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 text-gold" />
                  <span>{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[11px]',
                      tab === item.id
                        ? 'bg-ivory/15 text-ivory'
                        : 'bg-forest/10 text-forest'
                    )}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Main Panel */}
        <main className="lg:col-span-9">
          {/* TAB 1: SETTINGS */}
          {tab === 'settings' && (
            <form
              onSubmit={saveSettings}
              className="rounded-3xl border border-forest/10 bg-white p-7 shadow-sm space-y-6"
            >
              <div className="flex items-center justify-between border-b border-forest/10 pb-4">
                <div>
                  <h2 className="font-serif text-2xl font-medium text-forest">
                    Site &amp; Hero Settings
                  </h2>
                  <p className="text-xs text-forest/60">
                    All business contact info and hero messaging editable here.
                  </p>
                </div>
                <button type="submit" disabled={busy} className="btn-primary py-2.5 px-5 text-xs">
                  <Save className="h-3.5 w-3.5 text-gold" />
                  <span>Save Changes</span>
                </button>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-forest/70">Company Name</span>
                  <input
                    className="field-input mt-1.5"
                    value={settings.companyName}
                    onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-forest/70">Brand Name</span>
                  <input
                    className="field-input mt-1.5"
                    value={settings.brandName}
                    onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-forest/70">Email</span>
                  <input
                    className="field-input mt-1.5"
                    value={settings.email}
                    onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-forest/70">WhatsApp</span>
                  <input
                    className="field-input mt-1.5"
                    value={settings.whatsapp}
                    onChange={(e) =>
                      setSettings({ ...settings, whatsapp: e.target.value, phone: e.target.value })
                    }
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-forest/70">Location</span>
                  <input
                    className="field-input mt-1.5"
                    value={settings.location}
                    onChange={(e) => setSettings({ ...settings, location: e.target.value })}
                  />
                </label>
              </div>

              <div className="border-t border-forest/10 pt-5 space-y-4">
                <p className="eyebrow">Hero Copy (English)</p>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-forest/70">Headline</span>
                  <input
                    className="field-input mt-1.5"
                    value={settings.heroHeadline.en}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        heroHeadline: { ...settings.heroHeadline, en: e.target.value },
                      })
                    }
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-forest/70">Supporting Text</span>
                  <textarea
                    rows={2}
                    className="field-input mt-1.5"
                    value={settings.heroSubheadline.en}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        heroSubheadline: { ...settings.heroSubheadline, en: e.target.value },
                      })
                    }
                  />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-semibold uppercase tracking-wider text-forest/70">Primary CTA</span>
                    <input
                      className="field-input mt-1.5"
                      value={settings.heroPrimaryCta.en}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          heroPrimaryCta: { ...settings.heroPrimaryCta, en: e.target.value },
                        })
                      }
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold uppercase tracking-wider text-forest/70">Secondary CTA</span>
                    <input
                      className="field-input mt-1.5"
                      value={settings.heroSecondaryCta.en}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          heroSecondaryCta: { ...settings.heroSecondaryCta, en: e.target.value },
                        })
                      }
                    />
                  </label>
                </div>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-forest/70">Footer Note</span>
                  <textarea
                    rows={2}
                    className="field-input mt-1.5"
                    value={settings.footerNote.en}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        footerNote: { ...settings.footerNote, en: e.target.value },
                      })
                    }
                  />
                </label>
              </div>
            </form>
          )}

          {/* TAB 2: PRODUCTS */}
          {tab === 'products' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-serif text-2xl font-medium text-forest">
                  Products Catalog
                </h2>
                <button
                  type="button"
                  onClick={startNewProduct}
                  className="btn-primary py-2.5 px-5 text-xs"
                >
                  <Plus className="h-4 w-4 text-gold" />
                  <span>Add Product</span>
                </button>
              </div>

              {editingProduct && (
                <form
                  onSubmit={saveProduct}
                  className="rounded-3xl border border-gold/50 bg-white p-7 shadow-editorial space-y-5"
                >
                  <div className="flex items-center justify-between border-b border-forest/10 pb-3">
                    <h3 className="font-serif text-xl text-forest">
                      {editingProduct.id ? 'Edit Product' : 'New Product'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="text-xs font-semibold text-forest/60 hover:text-forest"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-semibold uppercase text-forest/70">Product Name (EN)</span>
                      <input
                        required
                        className="field-input mt-1"
                        value={editingProduct.name.en}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            name: { ...editingProduct.name, en: e.target.value },
                          })
                        }
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold uppercase text-forest/70">Slug (lowercase-dashes)</span>
                      <input
                        required
                        className="field-input mt-1"
                        value={editingProduct.slug}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                          })
                        }
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold uppercase text-forest/70">Category</span>
                      <select
                        className="field-input mt-1"
                        value={editingProduct.categorySlug}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            categorySlug: e.target.value,
                          })
                        }
                      >
                        {categories.map((c) => (
                          <option key={c.slug} value={c.slug}>
                            {c.name.en}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold uppercase text-forest/70">Image URL or Upload</span>
                      <div className="mt-1 flex gap-2">
                        <input
                          required
                          className="field-input"
                          value={editingProduct.imageUrl}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, imageUrl: e.target.value })
                          }
                        />
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-forest/20 bg-ivory-50 px-3.5 text-xs font-semibold text-forest hover:bg-ivory-200 shrink-0">
                          <Upload className="h-3.5 w-3.5" />
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleUploadImage(file);
                            }}
                          />
                        </label>
                      </div>
                    </label>
                  </div>

                  <label className="block">
                    <span className="text-xs font-semibold uppercase text-forest/70">Short Summary (EN)</span>
                    <textarea
                      required
                      rows={2}
                      className="field-input mt-1"
                      value={editingProduct.shortSummary.en}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          shortSummary: { ...editingProduct.shortSummary, en: e.target.value },
                        })
                      }
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold uppercase text-forest/70">Full Description (EN)</span>
                    <textarea
                      required
                      rows={3}
                      className="field-input mt-1"
                      value={editingProduct.description.en}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          description: { ...editingProduct.description, en: e.target.value },
                        })
                      }
                    />
                  </label>

                  <div className="flex flex-wrap gap-6 text-sm">
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={editingProduct.isFeatured}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, isFeatured: e.target.checked })
                        }
                        className="accent-forest"
                      />
                      <span>Featured on Home</span>
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={editingProduct.isPublished}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, isPublished: e.target.checked })
                        }
                        className="accent-forest"
                      />
                      <span>Published</span>
                    </label>
                  </div>

                  <div className="flex justify-end gap-3">
                    <button type="submit" disabled={busy} className="btn-primary py-2.5 px-6 text-xs">
                      <Save className="h-3.5 w-3.5 text-gold" />
                      <span>Save Product</span>
                    </button>
                  </div>
                </form>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                {products.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-4 rounded-2xl border border-forest/10 bg-white p-4 shadow-sm"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.imageUrl}
                      alt={p.name.en}
                      className="h-20 w-24 shrink-0 rounded-xl object-cover bg-ivory-200"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-serif text-lg text-forest">{p.name.en}</p>
                      <p className="text-xs text-forest/60">
                        {p.categorySlug} · {p.isPublished ? 'Published' : 'Draft'}
                        {p.isFeatured ? ' · Featured' : ''}
                      </p>
                      <div className="mt-2.5 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setEditingProduct(p)}
                          className="text-xs font-semibold text-forest underline underline-offset-2"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProduct(p.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: PAGE SECTIONS */}
          {tab === 'sections' && (
            <div className="space-y-5">
              <h2 className="font-serif text-2xl font-medium text-forest">
                Editable Page Copy Sections
              </h2>
              {sections.map((sec) => (
                <div
                  key={`${sec.pageSlug}-${sec.sectionKey}`}
                  className="rounded-3xl border border-forest/10 bg-white p-6 shadow-sm space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <p className="eyebrow">
                      {sec.pageSlug} · {sec.sectionKey}
                    </p>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => saveSection(sec)}
                      className="btn-primary py-2 px-4 text-xs"
                    >
                      <Save className="h-3.5 w-3.5 text-gold" />
                      <span>Save</span>
                    </button>
                  </div>
                  <input
                    className="field-input"
                    placeholder="Eyebrow"
                    value={sec.eyebrow.en}
                    onChange={(e) =>
                      setSections((prev) =>
                        prev.map((s) =>
                          s.id === sec.id
                            ? { ...s, eyebrow: { ...s.eyebrow, en: e.target.value } }
                            : s
                        )
                      )
                    }
                  />
                  <input
                    className="field-input"
                    placeholder="Heading"
                    value={sec.heading.en}
                    onChange={(e) =>
                      setSections((prev) =>
                        prev.map((s) =>
                          s.id === sec.id
                            ? { ...s, heading: { ...s.heading, en: e.target.value } }
                            : s
                        )
                      )
                    }
                  />
                  <textarea
                    rows={3}
                    className="field-input"
                    placeholder="Body"
                    value={sec.body.en}
                    onChange={(e) =>
                      setSections((prev) =>
                        prev.map((s) =>
                          s.id === sec.id
                            ? { ...s, body: { ...s.body, en: e.target.value } }
                            : s
                        )
                      )
                    }
                  />
                </div>
              ))}
            </div>
          )}

          {/* TAB 4: RFQs */}
          {tab === 'rfqs' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-serif text-2xl font-medium text-forest">
                  RFQ Inquiries ({rfqs.length})
                </h2>
                {rfqs.length > 0 && (
                  <button
                    type="button"
                    onClick={exportRfqsCsv}
                    className="btn-outline-dark py-2 px-4 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export CSV</span>
                  </button>
                )}
              </div>

              {rfqs.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-forest/20 bg-white py-16 text-center text-sm text-forest/60">
                  No RFQ inquiries recorded yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {rfqs.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-3xl border border-forest/10 bg-white p-6 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-forest/10 pb-4">
                        <div>
                          <span className="font-mono text-xs font-semibold text-gold-600">
                            {r.reference_code}
                          </span>
                          <h3 className="mt-1 font-serif text-xl text-forest">
                            {r.company_name}
                          </h3>
                          <p className="text-xs text-forest/65">
                            {r.contact_name} · {r.email} · {r.country}
                            {r.destination_port ? ` (${r.destination_port})` : ''}
                          </p>
                        </div>
                        <select
                          value={r.status}
                          onChange={(e) =>
                            updateRfqStatus(r.id, e.target.value as RfqStatus)
                          }
                          className="rounded-full border border-forest/20 bg-ivory-50 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-forest"
                        >
                          <option value="new">New</option>
                          <option value="reviewing">Reviewing</option>
                          <option value="quoted">Quoted</option>
                          <option value="closed">Closed</option>
                        </select>
                      </div>
                      <div className="mt-4 grid gap-3 text-xs text-forest/80 sm:grid-cols-3">
                        <p>
                          <strong>Products:</strong>{' '}
                          {Array.isArray(r.products_of_interest)
                            ? r.products_of_interest.join(', ')
                            : '—'}
                        </p>
                        <p>
                          <strong>Quantity:</strong>{' '}
                          {[r.quantity, r.unit].filter(Boolean).join(' ') || '—'}
                        </p>
                        <p>
                          <strong>Incoterms:</strong> {r.incoterms || '—'} ·{' '}
                          <strong>Sample:</strong> {r.sample_requested ? 'Yes' : 'No'}
                        </p>
                      </div>
                      {r.message && (
                        <p className="mt-3 rounded-xl bg-ivory-50 p-3 text-xs text-forest/75">
                          {r.message}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
