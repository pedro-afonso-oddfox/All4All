'use client';
import { useState, useEffect, useMemo, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { helpRequests as hrApi, news as newsApi, providers as providersApi } from '@/lib/api';
import HelpRequestCard from '@/components/HelpRequestCard';
import { useAuth } from '@/contexts/AuthContext';
import type { HelpRequest, NewsEvent, Provider } from '@/lib/types';

function computeMatchScore(provider: Provider, req: HelpRequest): number {
  const reqSkills = req.requiredSkills ?? [];
  const skillMatches = reqSkills.filter((s) => provider.skills.includes(s)).length;
  const categoryMatch = provider.categories.includes(req.category);
  const skillScore = reqSkills.length > 0 ? (skillMatches / reqSkills.length) * 70 : 0;
  return Math.round(skillScore + (categoryMatch ? 30 : 0));
}

const severityColor: Record<string, string> = {
  CRITICAL: 'text-red-600 bg-red-50 border-red-200',
  HIGH:     'text-orange-600 bg-orange-50 border-orange-200',
  MODERATE: 'text-yellow-600 bg-yellow-50 border-yellow-200',
  LOW:      'text-green-600 bg-green-50 border-green-200',
};

function LiveNeedCard({ event }: { event: NewsEvent }) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  function goToDetail() {
    sessionStorage.setItem('crisis-detail-data', JSON.stringify({ source: 'event', event }));
    router.push('/crisis-detail');
  }

  function goOfferHelp() {
    sessionStorage.setItem('offer-help-data', JSON.stringify({
      crisisId:   event.relatedCrisisId ?? null,
      crisisName: event.headline,
      crisisType: event.crisisType ?? null,
      severity:   event.severity ?? null,
      location:   event.location ?? null,
    }));
    router.push('/offer-help');
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2 mb-1">
        <button
          onClick={goToDetail}
          className="font-semibold text-gray-900 leading-tight hover:text-teal-600 transition-colors text-left"
        >
          {event.headline}
        </button>
        {event.severity && (
          <span className={`shrink-0 text-xs font-bold px-2 py-0.5 rounded-full border ${severityColor[event.severity] ?? 'text-gray-500 bg-gray-50 border-gray-200'}`}>
            {event.severity}
          </span>
        )}
      </div>

      <span className="text-xs text-green-600 font-medium bg-green-50 border border-green-200 px-2 py-0.5 rounded-full mb-2 inline-block">
        Live Event
      </span>

      {event.summary && (
        <p className="text-sm text-gray-600 line-clamp-2 mb-3 mt-1">{event.summary}</p>
      )}

      {event.professionsNeeded?.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {event.professionsNeeded.map((p) => (
            <span key={p} className="text-xs bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full">
              {p}
            </span>
          ))}
        </div>
      )}

      {event.resourcesNeeded?.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {event.resourcesNeeded.map((r) => (
            <span key={r} className="text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">
              {r.replace(/_/g, ' ')}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        {event.location && <p className="text-xs text-gray-400">📍 {event.location}</p>}

        {isAuthenticated ? (
          <button
            onClick={goOfferHelp}
            className="ml-auto text-sm font-semibold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1.5 rounded-lg transition-colors"
          >
            Apply to Help
          </button>
        ) : (
          <Link href="/register" className="ml-auto text-sm font-semibold text-teal-600 hover:underline">
            Sign up to apply →
          </Link>
        )}
      </div>
    </div>
  );
}

const URGENCY_ORDER: Record<string, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
const CATEGORIES = ['ALL', 'MEDICAL', 'RESCUE', 'CONSTRUCTION', 'FIREFIGHTING', 'LOGISTICS',
  'WATER_SANITATION', 'FOOD', 'SHELTER', 'POWER_ENERGY', 'COMMUNICATIONS', 'PSYCHOSOCIAL', 'OTHER'];

type SortBy = 'urgency' | 'date' | 'title';

function HelpRequestsContent() {
  const sp = useSearchParams();
  const crisisIdFilter = sp.get('crisisId') ?? '';
  const { role } = useAuth();

  const [requests, setRequests]         = useState<HelpRequest[]>([]);
  const [events, setEvents]             = useState<NewsEvent[]>([]);
  const [loading, setLoading]           = useState(true);
  const [query, setQuery]               = useState('');
  const [sortBy, setSortBy]             = useState<SortBy>('urgency');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [myProviderProfile, setMyProviderProfile] = useState<Provider | null>(null);

  useEffect(() => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (crisisIdFilter) params.crisisId = crisisIdFilter;
    Promise.all([hrApi.list(params), newsApi.events()])
      .then(([r, e]) => { setRequests(r); setEvents(e); })
      .finally(() => setLoading(false));
  }, [crisisIdFilter]);

  useEffect(() => {
    if (role === 'PROVIDER') {
      providersApi.me().then(setMyProviderProfile).catch(() => {});
    }
  }, [role]);

  const liveNeeds = useMemo(() => crisisIdFilter
    ? events.filter((e) => String(e.relatedCrisisId) === crisisIdFilter)
    : events.filter((e) => (e.resourcesNeeded?.length ?? 0) > 0 || (e.professionsNeeded?.length ?? 0) > 0),
  [events, crisisIdFilter]);

  const filteredRequests = useMemo(() => {
    let items = requests;
    if (categoryFilter !== 'ALL') items = items.filter((r) => r.category === categoryFilter);
    if (query.trim()) {
      const q = query.toLowerCase();
      items = items.filter((r) =>
        r.title.toLowerCase().includes(q) ||
        (r.crisisName ?? '').toLowerCase().includes(q) ||
        (r.location ?? '').toLowerCase().includes(q) ||
        r.requiredSkills?.some((s) => s.toLowerCase().includes(q))
      );
    }
    return [...items].sort((a, b) => {
      if (sortBy === 'urgency') return (URGENCY_ORDER[a.urgency] ?? 9) - (URGENCY_ORDER[b.urgency] ?? 9);
      if (sortBy === 'title')   return a.title.localeCompare(b.title);
      return 0;
    });
  }, [requests, query, sortBy, categoryFilter]);

  const filteredLive = useMemo(() => {
    if (!query.trim()) return liveNeeds;
    const q = query.toLowerCase();
    return liveNeeds.filter((e) =>
      e.headline.toLowerCase().includes(q) ||
      (e.location ?? '').toLowerCase().includes(q) ||
      e.resourcesNeeded?.some((r) => r.toLowerCase().includes(q)) ||
      e.professionsNeeded?.some((p) => p.toLowerCase().includes(q))
    );
  }, [liveNeeds, query]);

  const isEmpty = filteredRequests.length === 0 && filteredLive.length === 0;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-3xl font-bold text-gray-900">Help Requests</h1>
        {!loading && (
          <span className="text-sm text-gray-400">
            {filteredRequests.length + filteredLive.length} open needs
          </span>
        )}
      </div>
      <p className="text-gray-500 mb-6">
        Open needs from crisis coordinators and AI-detected situations worldwide
      </p>

      {/* Filter bar */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="flex items-center border border-gray-200 rounded-lg px-3 py-2 bg-white gap-2 flex-1 min-w-56">
          <span className="text-gray-400 text-sm">🔍</span>
          <input
            type="text"
            placeholder="Search by title, crisis, location or skill…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 text-sm outline-none placeholder-gray-400 bg-transparent"
          />
          {query && (
            <button onClick={() => setQuery('')} className="text-gray-400 hover:text-gray-600 text-lg leading-none p-2 -m-2">×</button>
          )}
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-gray-700 outline-none focus:ring-2 focus:ring-teal-500"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c === 'ALL' ? 'All categories' : c.replace(/_/g, ' ')}</option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortBy)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-gray-700 outline-none focus:ring-2 focus:ring-teal-500"
        >
          <option value="urgency">Sort: Urgency</option>
          <option value="title">Sort: A – Z</option>
        </select>
      </div>

      {loading ? (
        <div className="text-center py-20 text-gray-400">Loading…</div>
      ) : isEmpty ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-5xl mb-3">🙌</p>
          <p className="font-medium">{query || categoryFilter !== 'ALL' ? 'No results match your search' : 'No open help requests right now'}</p>
          {(query || categoryFilter !== 'ALL') && (
            <button onClick={() => { setQuery(''); setCategoryFilter('ALL'); }} className="mt-3 text-sm text-teal-600 hover:underline">
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {filteredRequests.map((req) => (
            <HelpRequestCard
              key={req.id}
              req={req}
              matchScore={myProviderProfile ? computeMatchScore(myProviderProfile, req) : undefined}
            />
          ))}
          {filteredLive.map((e) => <LiveNeedCard key={e.id} event={e} />)}
        </div>
      )}
    </div>
  );
}

export default function HelpRequestsPage() {
  return (
    <Suspense fallback={<div className="max-w-5xl mx-auto px-4 py-20 text-center text-gray-400">Loading…</div>}>
      <HelpRequestsContent />
    </Suspense>
  );
}
