import type { MetadataRoute } from 'next';
import { SITE } from './layout';

/** The public pages. Sign-in and the API are left out: there is nothing there to find. */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE}/`, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE}/learn`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE}/plans`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE}/privacy`, lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE}/terms`, lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE}/accessibility`, lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE}/ios/privacy`, lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE}/ios/support`, lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
  ];
}
