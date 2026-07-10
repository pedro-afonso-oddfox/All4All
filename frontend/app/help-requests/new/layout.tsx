import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Post a Help Request',
  robots: { index: false, follow: true },
};

export default function NewHelpRequestLayout({ children }: { children: React.ReactNode }) {
  return children;
}
