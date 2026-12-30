import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'SSS Coir — SSS & COMPANY',
    short_name: 'SSS Coir',
    description:
      'Coconut coir solutions for international business requirements from Pollachi, Tamil Nadu, India.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F5F1E8',
    theme_color: '#12372A',
  };
}
