import { SITE_URL } from '@/lib/config';
import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const site = SITE_URL;
  return ['', '/reglas', '/tienda', '/privacidad', '/terminos', '/reembolsos', '/contacto'].map((p) => ({ url: `${site}${p}`, changeFrequency: 'weekly' }));
}
