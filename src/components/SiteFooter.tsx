import { useLocale, useTranslations } from 'next-intl';
import { ArrowUpRight, Mail, MapPin, MessageCircle } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { BrandMark } from './BrandMark';
import { formatWhatsAppHref } from '@/lib/utils';
import { getLocalized, type SiteSettings } from '@/lib/types/cms';

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  const t = useTranslations('footer');
  const navT = useTranslations('nav');
  const locale = useLocale();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-ivory/10 bg-obsidian text-ivory">
      <div className="editorial-container py-20 lg:py-24">
        <div className="grid gap-14 lg:grid-cols-12">
          {/* Brand Block */}
          <div className="lg:col-span-5">
            <div className="flex items-center gap-3.5">
              <BrandMark className="h-11 w-11 text-ivory" accentColor="#D4B478" />
              <div>
                <p className="font-serif text-3xl font-medium tracking-[0.04em] text-ivory">
                  {settings.brandName}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold">
                  {settings.companyName}
                </p>
              </div>
            </div>
            <p className="mt-6 max-w-md text-sm leading-relaxed text-sage">
              {getLocalized(settings.footerNote, locale)}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/contact" className="btn-gold">
                <span>{navT('requestQuote')}</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <a
                href={formatWhatsAppHref(
                  settings.whatsapp,
                  'Hello SSS Coir, I would like to discuss coconut coir products.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline-light"
              >
                <MessageCircle className="h-4 w-4 text-gold" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Primary Navigation */}
          <div className="lg:col-span-2">
            <p className="eyebrow-light">{t('navigate')}</p>
            <ul className="mt-6 space-y-3 text-sm text-sage">
              <li>
                <Link href="/" className="transition-colors hover:text-gold">
                  {navT('home')}
                </Link>
              </li>
              <li>
                <Link href="/products" className="transition-colors hover:text-gold">
                  {navT('products')}
                </Link>
              </li>
              <li>
                <Link href="/about" className="transition-colors hover:text-gold">
                  {navT('about')}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition-colors hover:text-gold">
                  {navT('contact')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Direct Contact */}
          <div className="lg:col-span-3">
            <p className="eyebrow-light">{t('connect')}</p>
            <ul className="mt-6 space-y-4 text-sm text-ivory/85">
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <a
                  href={`mailto:${settings.email}`}
                  className="transition-colors hover:text-gold"
                >
                  {settings.email}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <a
                  href={formatWhatsAppHref(settings.whatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-gold"
                >
                  {settings.whatsapp}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span className="text-sage">{settings.location}</span>
              </li>
            </ul>
          </div>

          {/* Legal & CMS */}
          <div className="lg:col-span-2">
            <p className="eyebrow-light">{t('legal')}</p>
            <ul className="mt-6 space-y-3 text-sm text-sage">
              <li>
                <Link href="/privacy" className="transition-colors hover:text-gold">
                  {t('privacy')}
                </Link>
              </li>
              <li>
                <Link href="/terms" className="transition-colors hover:text-gold">
                  {t('terms')}
                </Link>
              </li>
              <li>
                <a
                  href="/admin"
                  className="inline-flex items-center gap-1 transition-colors hover:text-gold"
                >
                  <span>{t('admin')}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-4 border-t border-ivory/10 pt-8 text-xs text-sage/75 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {settings.companyName} ({settings.brandName}). {t('rights')}
          </p>
          <p>{settings.domain.replace(/^https?:\/\//, '')}</p>
        </div>
      </div>
    </footer>
  );
}
