import type { Metadata } from 'next';
import { TITLE_TEMPLATE } from '@/lib/site';

export const metadata: Metadata = {
  // Explicit template (not just a string) so it still propagates to nested
  // segments like /help-requests/[id] and /help-requests/new — see lib/site.ts.
  title: { template: TITLE_TEMPLATE, default: 'Open Help Requests' },
  description:
    'Browse verified help requests from crisis response teams worldwide — medical, logistics, water & sanitation, and more. Offer your skills where they\'re needed most.',
};

export default function HelpRequestsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
