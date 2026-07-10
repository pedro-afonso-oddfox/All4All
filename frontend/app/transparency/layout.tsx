import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Transparency Report',
  description:
    'See exactly how donations move on AllForAll — from pledged to received, allocated and distributed. Every figure labelled honestly, including what\'s self-reported.',
};

export default function TransparencyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
