import type { Metadata } from 'next';

// Mid-funnel step (requires picking a crisis and, for submission, an account) —
// not a landing page in its own right. The public entry point for this flow is /explore.
export const metadata: Metadata = {
  title: 'Offer Your Skills',
  robots: { index: false, follow: true },
};

export default function OfferHelpLayout({ children }: { children: React.ReactNode }) {
  return children;
}
