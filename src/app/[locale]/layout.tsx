import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { getProductCategories, getSiteSettings } from '@/lib/cms/queries';
import { Preloader } from '@/components/Preloader';
import { ScrollProgressBar } from '@/components/ScrollProgressBar';
import { SmoothScrollProvider } from '@/components/SmoothScrollProvider';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { PageTransition } from '@/components/PageTransition';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const [messages, settings, categories] = await Promise.all([
    getMessages(),
    getSiteSettings(),
    getProductCategories(),
  ]);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: settings.companyName,
    alternateName: settings.brandName,
    url: settings.domain,
    email: settings.email,
    telephone: settings.whatsapp,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Pollachi',
      addressRegion: 'Tamil Nadu',
      addressCountry: 'IN',
    },
    description:
      'Coconut coir and related products for international importers, wholesalers, distributors, and commercial buyers.',
  };

  return (
    <NextIntlClientProvider messages={messages}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Preloader />
      <ScrollProgressBar />
      <SmoothScrollProvider>
        <SiteHeader settings={settings} categories={categories} />
        <main className="min-h-screen">
          <PageTransition>{children}</PageTransition>
        </main>
        <SiteFooter settings={settings} />
      </SmoothScrollProvider>
    </NextIntlClientProvider>
  );
}
