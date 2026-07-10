import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';
import { crises as crisesApi, helpRequests as helpRequestsApi } from '@/lib/api';

const STATIC_PAGES: MetadataRoute.Sitemap = [
  { url: `${SITE_URL}/`, changeFrequency: 'daily', priority: 1.0 },
  { url: `${SITE_URL}/explore`, changeFrequency: 'daily', priority: 0.9 },
  { url: `${SITE_URL}/help-requests`, changeFrequency: 'daily', priority: 0.8 },
  { url: `${SITE_URL}/about`, changeFrequency: 'monthly', priority: 0.7 },
  { url: `${SITE_URL}/register`, changeFrequency: 'monthly', priority: 0.7 },
  { url: `${SITE_URL}/donate`, changeFrequency: 'monthly', priority: 0.6 },
  { url: `${SITE_URL}/transparency`, changeFrequency: 'monthly', priority: 0.6 },
  { url: `${SITE_URL}/vetting`, changeFrequency: 'monthly', priority: 0.5 },
  { url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.3 },
  { url: `${SITE_URL}/terms`, changeFrequency: 'yearly', priority: 0.3 },
  { url: `${SITE_URL}/cookies`, changeFrequency: 'yearly', priority: 0.3 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let crisisPages: MetadataRoute.Sitemap = [];
  let helpRequestPages: MetadataRoute.Sitemap = [];

  try {
    const crises = await crisesApi.list();
    crisisPages = crises.map((c) => ({
      url: `${SITE_URL}/crises/${c.id}`,
      changeFrequency: 'daily' as const,
      priority: 0.8,
    }));
  } catch {
    // Build/render must still succeed if the API is briefly unreachable.
  }

  try {
    const requests = await helpRequestsApi.list({ openOnly: true });
    helpRequestPages = requests.map((r) => ({
      url: `${SITE_URL}/help-requests/${r.id}`,
      changeFrequency: 'daily' as const,
      priority: 0.7,
    }));
  } catch {
    // Build/render must still succeed if the API is briefly unreachable.
  }

  return [...STATIC_PAGES, ...crisisPages, ...helpRequestPages];
}
