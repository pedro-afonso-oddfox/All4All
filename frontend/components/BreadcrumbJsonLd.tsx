import { jsonLd } from '@/lib/json-ld';
import { SITE_URL } from '@/lib/site';

interface Crumb {
  label: string;
  href?: string;
}

// Structured data counterpart to <Breadcrumb> — same crumbs, rendered as
// schema.org BreadcrumbList so Google can show the trail in search results.
export default function BreadcrumbJsonLd({ crumbs }: { crumbs: Crumb[] }) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: crumb.label,
      ...(crumb.href ? { item: `${SITE_URL}${crumb.href}` } : {}),
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonLd(schema) }}
    />
  );
}
