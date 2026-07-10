import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/dashboard',
        '/settings',
        '/profile/setup',
        '/login',
        '/forgot-password',
        '/reset-password',
        '/verify-email',
        '/verify-email-sent',
        '/help-requests/new',
        '/crisis-detail',
        '/offer-help',
        '/providers/',
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
