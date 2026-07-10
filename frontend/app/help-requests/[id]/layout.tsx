import type { Metadata } from 'next';
import { helpRequests } from '@/lib/api';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  try {
    const req = await helpRequests.get(Number(id));
    const desc = req.description
      ?? `${req.title}${req.crisisName ? ` — ${req.crisisName}` : ''}${req.location ? ` (${req.location})` : ''}. A verified help request on AllForAll.`;
    return {
      title: req.title,
      description: desc,
      openGraph: { title: req.title, description: desc, type: 'article' },
      twitter: { title: req.title, description: desc },
    };
  } catch {
    return { title: 'Help Request' };
  }
}

export default function HelpRequestDetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
