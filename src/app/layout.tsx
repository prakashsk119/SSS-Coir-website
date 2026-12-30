import { Cormorant_Garamond, Manrope } from 'next/font/google';
import { getLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-manrope',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'https://ssscoir.com'
  ),
  title: {
    default: 'SSS Coir | SSS & COMPANY — Coconut Coir Export from Pollachi, India',
    template: '%s | SSS Coir — SSS & COMPANY',
  },
  description:
    'Discover coconut coir solutions for international business requirements from SSS & COMPANY (SSS Coir), Pollachi, Tamil Nadu, India.',
  openGraph: {
    type: 'website',
    siteName: 'SSS Coir',
    locale: 'en_US',
    url: 'https://ssscoir.com',
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let lang = 'en';
  try {
    lang = await getLocale();
  } catch {
    lang = 'en';
  }

  return (
    <html
      lang={lang}
      className={`${cormorant.variable} ${manrope.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased bg-obsidian text-ivory selection:bg-gold selection:text-obsidian">
        {children}
      </body>
    </html>
  );
}
