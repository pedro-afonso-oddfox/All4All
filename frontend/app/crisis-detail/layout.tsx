import type { Metadata } from 'next';

// Query-param based route (?id=...), not a stable crawlable URL — the
// canonical, indexable version of a crisis page is /crises/[id].
export const metadata: Metadata = {
  title: 'Crisis Detail',
  robots: { index: false, follow: true },
};

export default function CrisisDetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
