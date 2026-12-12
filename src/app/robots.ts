import type { MetadataRoute } from 'next';
import { indexable, siteUrl } from './site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    ...(indexable ? { sitemap: new URL('/sitemap.xml', siteUrl).href } : {}),
  };
}
