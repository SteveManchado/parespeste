import { SITE_URL } from '@/lib/config';
import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const site = SITE_URL;
  const lastModified = new Date();
  return ['', '/tutorial', '/tutorial/arcade', '/reglas', '/tienda', '/ranking', '/ideas', '/privacidad', '/terminos', '/reembolsos', '/contacto'].map((p) => ({
    url: `${site}${p || '/'}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: p ? 0.6 : 1,
  }));
}
