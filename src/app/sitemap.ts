import type { MetadataRoute } from 'next';
import { getReviews, reviewPath } from '@/lib/reviews';
import { siteUrl } from './site';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [
    { url: siteUrl.href },
    ...(await getReviews()).map(({ slug }) => ({ url: new URL(reviewPath(slug), siteUrl).href })),
  ];
}
