'use client';

import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, ChevronDown, Globe, Menu, X } from 'lucide-react';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { LOCALE_LABELS, routing, type AppLocale } from '@/i18n/routing';
import { BrandMark } from './BrandMark';
import { MagneticButton } from './MagneticButton';
import { cn } from '@/lib/utils';
import type { ProductCategory, SiteSettings } from '@/lib/types/cms';
import { getLocalized } from '@/lib/types/cms';

export function SiteHeader({
  settings,
  categories,
}: {
  settings: SiteSettings;
  categories: ProductCategory[];
}) {
  const t = useTranslations('nav');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const isHome = pathname === '/';

  const [scrolled, setScrolled] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownTimer = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setProductsOpen(false);
    setLangOpen(false);
  }, [pathname]);

  const darkSurface = isHome;
  const solidLight = !darkSurface;

  const openProducts = () => {
    if (dropdownTimer.current) window.clearTimeout(dropdownTimer.current);
    setProductsOpen(true);
  };
  const closeProducts = () => {
    dropdownTimer.current = window.setTimeout(() => setProductsOpen(false), 150);
  };

  const switchLocale = (nextLocale: AppLocale) => {
    router.replace(pathname, { locale: nextLocale });
    setLangOpen(false);
  };

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-all duration-500',
        darkSurface
          ? scrolled || mobileOpen
            ? 'border-b border-ivory/10 bg-obsidian/80 backdrop-blur-xl'
            : 'border-b border-transparent bg-transparent'
          : scrolled || mobileOpen
          ? 'border-b border-forest/10 bg-ivory/90 backdrop-blur-xl shadow-sm'
          : 'border-b border-forest/10 bg-ivory/75 backdrop-blur-md'
      )}
    >
      <div className="editorial-container flex h-20 items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link
          href="/"
          className="group flex items-center gap-3.5 focus-visible:outline-none"
          aria-label={`${settings.brandName} Home`}
        >
          <BrandMark
            className={cn(
              'h-9 w-9 transition-transform duration-700 ease-out group-hover:rotate-12',
              solidLight ? 'text-obsidian' : 'text-ivory'
            )}
            accentColor="#D4B478"
          />
          <div className="flex flex-col leading-none">
            <span
              className={cn(
                'font-serif text-2xl font-medium tracking-[0.04em] transition-colors',
                solidLight ? 'text-obsidian' : 'text-ivory'
              )}
            >
              {settings.brandName}
            </span>
            <span
              className={cn(
                'mt-0.5 text-[9px] font-semibold uppercase tracking-[0.3em]',
                solidLight ? 'text-coir' : 'text-gold'
              )}
            >
              {settings.companyName}
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav
          className="hidden items-center gap-9 lg:flex"
          aria-label="Primary Navigation"
        >
          <Link
            href="/"
            data-active={pathname === '/'}
            className={cn(
              'nav-link-line text-xs font-medium uppercase tracking-[0.2em] transition-colors',
              pathname === '/'
                ? solidLight
                  ? 'text-obsidian font-semibold'
                  : 'text-gold'
                : solidLight
                ? 'text-obsidian/70 hover:text-obsidian'
                : 'text-ivory/80 hover:text-ivory'
            )}
          >
            {t('home')}
          </Link>

          {/* Products Dropdown */}
          <div
            className="relative"
            onMouseEnter={openProducts}
            onMouseLeave={closeProducts}
          >
            <button
              type="button"
              onClick={() => setProductsOpen((v) => !v)}
              aria-expanded={productsOpen}
              data-active={pathname.startsWith('/products')}
              className={cn(
                'nav-link-line text-xs font-medium uppercase tracking-[0.2em] transition-colors',
                pathname.startsWith('/products')
                  ? solidLight
                    ? 'text-obsidian font-semibold'
                    : 'text-gold'
                  : solidLight
                  ? 'text-obsidian/70 hover:text-obsidian'
                  : 'text-ivory/80 hover:text-ivory'
              )}
            >
              <span>{t('products')}</span>
              <ChevronDown
                className={cn(
                  'h-3.5 w-3.5 transition-transform duration-300',
                  productsOpen && 'rotate-180'
                )}
              />
            </button>

            <AnimatePresence>
              {productsOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    'absolute left-1/2 top-full mt-4 w-[380px] -translate-x-1/2 rounded-2xl border p-4 shadow-luxury-dark backdrop-blur-2xl',
                    darkSurface
                      ? 'border-gold/20 bg-obsidian/95 text-ivory'
                      : 'border-forest/10 bg-ivory-50/95 text-obsidian'
                  )}
                >
                  <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-gold">
                    {t('categories')}
                  </p>
                  <ul className="space-y-1">
                    {categories.map((cat) => (
                      <li key={cat.id}>
                        <Link
                          href={`/products?category=${cat.slug}`}
                          className={cn(
                            'group flex items-start justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors',
                            darkSurface ? 'hover:bg-ivory/5' : 'hover:bg-forest/5'
                          )}
                        >
                          <div>
                            <p className="font-serif text-lg font-medium leading-tight">
                              {getLocalized(cat.name, locale)}
                            </p>
                            <p
                              className={cn(
                                'mt-0.5 line-clamp-1 text-xs',
                                darkSurface ? 'text-sage' : 'text-obsidian/60'
                              )}
                            >
                              {getLocalized(cat.description, locale)}
                            </p>
                          </div>
                          <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-gold opacity-0 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <div
                    className={cn(
                      'mt-3 border-t pt-3',
                      darkSurface ? 'border-ivory/10' : 'border-forest/10'
                    )}
                  >
                    <Link
                      href="/products"
                      className="flex items-center justify-between rounded-xl bg-gold px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-obsidian transition-colors hover:bg-gold-300"
                    >
                      <span>{t('allProducts')}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Link
            href="/about"
            data-active={pathname.startsWith('/about')}
            className={cn(
              'nav-link-line text-xs font-medium uppercase tracking-[0.2em] transition-colors',
              pathname.startsWith('/about')
                ? solidLight
                  ? 'text-obsidian font-semibold'
                  : 'text-gold'
                : solidLight
                ? 'text-obsidian/70 hover:text-obsidian'
                : 'text-ivory/80 hover:text-ivory'
            )}
          >
            {t('about')}
          </Link>

          <Link
            href="/contact"
            data-active={pathname.startsWith('/contact')}
            className={cn(
              'nav-link-line text-xs font-medium uppercase tracking-[0.2em] transition-colors',
              pathname.startsWith('/contact')
                ? solidLight
                  ? 'text-obsidian font-semibold'
                  : 'text-gold'
                : solidLight
                ? 'text-obsidian/70 hover:text-obsidian'
                : 'text-ivory/80 hover:text-ivory'
            )}
          >
            {t('contact')}
          </Link>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-3">
          {/* Language Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((v) => !v)}
              aria-label="Select Language"
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest transition-colors',
                solidLight
                  ? 'border-forest/15 text-obsidian hover:bg-forest/5'
                  : 'border-ivory/20 text-ivory hover:border-gold hover:text-gold'
              )}
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{locale}</span>
            </button>
            <AnimatePresence>
              {langOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.18 }}
                  className={cn(
                    'absolute right-0 top-full mt-2 w-36 rounded-xl border p-1.5 shadow-editorial',
                    darkSurface
                      ? 'border-gold/20 bg-obsidian text-ivory'
                      : 'border-forest/10 bg-ivory-50 text-obsidian'
                  )}
                >
                  {routing.locales.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => switchLocale(code)}
                      className={cn(
                        'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors',
                        code === locale
                          ? 'bg-gold text-obsidian font-semibold'
                          : darkSurface
                          ? 'text-ivory/80 hover:bg-ivory/10'
                          : 'text-obsidian/80 hover:bg-forest/5'
                      )}
                    >
                      <span>{LOCALE_LABELS[code]}</span>
                      <span className="uppercase opacity-70">{code}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <MagneticButton className="hidden sm:inline-block" strength={0.22}>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-obsidian transition-colors duration-300 hover:bg-gold-300"
            >
              <span>{t('requestQuote')}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </MagneticButton>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? t('close') : t('menu')}
            className={cn(
              'inline-flex h-10 w-10 items-center justify-center rounded-full border lg:hidden transition-colors',
              solidLight
                ? 'border-forest/15 text-obsidian'
                : 'border-ivory/25 text-ivory'
            )}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Full Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-ivory/10 bg-obsidian text-ivory lg:hidden"
          >
            <div className="editorial-container flex flex-col gap-2 py-8">
              {[
                { href: '/', label: t('home') },
                { href: '/products', label: t('products') },
                { href: '/about', label: t('about') },
                { href: '/contact', label: t('contact') },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="border-b border-ivory/10 py-3 font-serif text-3xl text-ivory transition-colors hover:text-gold"
                >
                  {item.label}
                </Link>
              ))}
              <Link href="/contact" className="btn-gold mt-6 w-full justify-center">
                <span>{t('requestQuote')}</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
