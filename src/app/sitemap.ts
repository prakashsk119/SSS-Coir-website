import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ssscoir.com';
  const routes = ['', '/products', '/about', '/contact', '/privacy', '/terms'];
  const locales = ['', '/de', '/es', '/fr'];

  const entries: MetadataRoute.Sitemap = [];
  for (const locale of locales) {
    for (const route of routes) {
      entries.push({
        url: `${baseUrl}${locale}${route}`,
        lastModified: new Date(),
        changeFrequency: route === '/products' ? 'weekly' : 'monthly',
        priority: route === '' ? 1 : route === '/products' ? 0.9 : 0.7,
      });
    }
  }
  return entries;
}
