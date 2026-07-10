import type { Metadata } from 'next';
import HelpRequestCard from '@/components/HelpRequestCard';
import CrisisContactsPanel from '@/components/CrisisContactsPanel';
import Breadcrumb from '@/components/Breadcrumb';
import BreadcrumbJsonLd from '@/components/BreadcrumbJsonLd';
import Link from 'next/link';
import type { Crisis, HelpRequest } from '@/lib/types';
import { SITE_URL } from '@/lib/site';

const severityColor: Record<string, string> = {
  CRITICAL: 'bg-red-100 text-red-700',
  HIGH: 'bg-orange-100 text-orange-700',
  MODERATE: 'bg-yellow-100 text-yellow-700',
  LOW: 'bg-green-100 text-green-700',
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080';

async function getCrisis(id: string): Promise<Crisis | null> {
  try {
    const res = await fetch(`${API_BASE}/api/crises/${id}`, { cache: 'no-store' });
    return res.ok ? res.json() : null;
  } catch { return null; }
}

async function getHelpRequests(crisisId: string): Promise<HelpRequest[]> {
  try {
    const res = await fetch(`${API_BASE}/api/help-requests?crisisId=${crisisId}`, { cache: 'no-store' });
    return res.ok ? res.json() : [];
  } catch { return []; }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const crisis = await getCrisis(id);
  if (!crisis) return { title: 'Crisis Not Found' };
  const typeLabel = crisis.type.replace(/_/g, ' ').toLowerCase();
  const desc = crisis.description
    ?? `Active ${typeLabel} crisis${crisis.location ? ` in ${crisis.location}` : ''}. Connect with response teams and donate to verified organisations.`;
  return {
    title: crisis.name,
    description: desc,
    openGraph: {
      title: `${crisis.name} — AllForAll Crisis Response`,
      description: desc,
      type: 'article',
      url: `${SITE_URL}/crises/${id}`,
      siteName: 'AllForAll',
    },
    twitter: {
      title: `${crisis.name} — AllForAll Crisis Response`,
      description: desc,
    },
  };
}

export default async function CrisisDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [crisis, helpRequests] = await Promise.all([getCrisis(id), getHelpRequests(id)]);

  if (!crisis) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-gray-400">
        <p className="text-5xl mb-3">❓</p>
        <p className="font-medium">Crisis not found</p>
        <Link href="/explore" className="mt-4 inline-block text-teal-600 hover:underline">← Back to explore</Link>
      </div>
    );
  }

  const open = helpRequests.filter((r) => r.status === 'OPEN');
  const crumbs = [{ label: 'Explore', href: '/explore' }, { label: crisis.name }];

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <BreadcrumbJsonLd crumbs={crumbs} />
      <Breadcrumb crumbs={crumbs} />

      {/* Header */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <div className="flex flex-wrap items-start gap-3 mb-3">
          <h1 className="text-2xl font-bold text-gray-900 flex-1">{crisis.name}</h1>
          <span className={`text-sm font-bold px-3 py-1 rounded-full ${severityColor[crisis.severity] ?? 'bg-gray-100 text-gray-600'}`}>
            {crisis.severity}
          </span>
          <span className="text-sm bg-gray-100 text-gray-600 px-3 py-1 rounded-full">
            {crisis.status}
          </span>
        </div>

        {crisis.location && <p className="text-gray-500 mb-2">📍 {crisis.location}</p>}
        {crisis.startedOn && <p className="text-xs text-gray-400 mb-3">Started: {crisis.startedOn}</p>}
        {crisis.description && <p className="text-gray-700 leading-relaxed">{crisis.description}</p>}

        {/* Action bar */}
        <div className="flex gap-3 mt-5 flex-wrap">
          <Link
            href={`/donate?crisisId=${crisis.id}&crisisName=${encodeURIComponent(crisis.name)}&crisisType=${crisis.type}&severity=${crisis.severity}&location=${encodeURIComponent(crisis.location ?? '')}`}
            className="bg-amber-500 hover:bg-amber-600 text-white font-semibold px-5 py-2 rounded-full text-sm transition-colors"
          >
            💛 Donate to this crisis
          </Link>
          <Link
            href={`/help-requests/new?crisisId=${crisis.id}`}
            className="bg-orange-500 hover:bg-orange-600 text-white font-semibold px-5 py-2 rounded-full text-sm transition-colors"
          >
            🙋 Post a help request
          </Link>
        </div>
      </div>

      {/* Help Requests */}
      <h2 className="text-lg font-bold text-gray-900 mb-4">
        Open needs ({open.length})
      </h2>

      {open.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {open.map((req) => <HelpRequestCard key={req.id} req={req} />)}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200 text-gray-400">
          <p className="text-3xl mb-2">✅</p>
          <p>No open help requests for this crisis yet</p>
          <Link href={`/help-requests/new?crisisId=${crisis.id}`}
            className="mt-3 inline-block text-teal-600 hover:underline text-sm">
            Post the first request →
          </Link>
        </div>
      )}

      {/* Response Organizations — lazy-loaded client component */}
      <div className="mt-8 bg-white rounded-xl border border-gray-200 p-6">
        <CrisisContactsPanel crisisId={crisis.id} />
      </div>
    </div>
  );
}
