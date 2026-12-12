import { SITE_URL } from '@/lib/config';
import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const site = SITE_URL;
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/sala/', '/api/'] }], sitemap: `${site}/sitemap.xml` };
}
