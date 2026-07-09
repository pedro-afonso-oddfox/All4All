'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { NewsEvent } from '@/lib/types';

const severityColor: Record<string, string> = {
  CRITICAL: 'bg-red-600 text-white',
  HIGH: 'bg-orange-500 text-white',
  MODERATE: 'bg-yellow-500 text-black',
  LOW: 'bg-green-500 text-white',
};

const typeEmoji: Record<string, string> = {
  NATURAL_DISASTER: '🌊',
  WAR: '⚔️',
  DISEASE_OUTBREAK: '🦠',
  FAMINE: '🌾',
  POLITICAL_INSTABILITY: '🏛️',
  OTHER: '🚨',
};

interface Props {
  event: NewsEvent;
  isNew?: boolean;
}

export default function NewsEventCard({ event, isNew }: Props) {
  const router = useRouter();

  const exploreHref = event.relatedCrisisId != null
    ? `/explore?select=c-${event.relatedCrisisId}`
    : '/explore';

  function openDonate(e: React.MouseEvent) {
    e.stopPropagation();
    sessionStorage.setItem('feed-return-scroll', String(window.scrollY));
    const params = new URLSearchParams();
    if (event.relatedCrisisId) params.set('crisisId', String(event.relatedCrisisId));
    params.set('crisisName', event.headline);
    if (event.crisisType) params.set('crisisType', event.crisisType);
    if (event.severity)   params.set('severity', event.severity);
    if (event.location)   params.set('location', event.location);
    router.push(`/donate?${params.toString()}`);
  }

  function openDetail(e: React.MouseEvent) {
    // Don't navigate when clicking the location pin or action buttons
    const target = e.target as HTMLElement;
    if (target.closest('a') || target.closest('button')) return;
    sessionStorage.setItem('feed-return-scroll', String(window.scrollY));
    sessionStorage.setItem('crisis-detail-data', JSON.stringify({ source: 'event', event }));
    router.push('/crisis-detail');
  }

  function openDetailFromHeadline() {
    sessionStorage.setItem('feed-return-scroll', String(window.scrollY));
    sessionStorage.setItem('crisis-detail-data', JSON.stringify({ source: 'event', event }));
    router.push('/crisis-detail');
  }

  function openOfferHelp(e: React.MouseEvent) {
    e.stopPropagation();
    sessionStorage.setItem('feed-return-scroll', String(window.scrollY));
    // Store crisis context so offer-help can pre-select it (persists through login redirect too)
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
    <div
      onClick={openDetail}
      className={`cursor-pointer bg-white rounded-xl border ${isNew ? 'border-orange-400 shadow-orange-100 shadow-lg animate-pulse-once' : 'border-gray-200 shadow-sm hover:border-gray-300 hover:bg-gray-50'} p-5 transition-all flex flex-col hover:shadow-md`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-2xl shrink-0">{typeEmoji[event.crisisType ?? ''] ?? '🚨'}</span>
          <div className="min-w-0">
            {/* Headline — navigates to AI crisis detail page */}
            <button
              onClick={(e) => { e.stopPropagation(); openDetailFromHeadline(); }}
              className="font-semibold text-gray-900 text-sm leading-tight line-clamp-2 hover:text-teal-600 text-left transition-colors w-full"
            >
              {event.headline}
            </button>

            {/* Location pin — only shown when there's a linked crisis to select on the map */}
            {event.location && event.relatedCrisisId != null && (
              <Link
                href={exploreHref}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-teal-600 hover:underline mt-0.5 transition-colors"
              >
                📍 {event.location}
              </Link>
            )}
            {/* Show location as plain text when there's no map pin to link to */}
            {event.location && event.relatedCrisisId == null && (
              <span className="text-xs text-gray-400 mt-0.5">📍 {event.location}</span>
            )}
          </div>
        </div>
        {event.severity && (
          <span className={`shrink-0 text-xs font-bold px-2 py-0.5 rounded-full ${severityColor[event.severity] ?? 'bg-gray-200'}`}>
            {event.severity}
          </span>
        )}
      </div>

      {/* AI summary */}
      {event.summary && (
        <p className="text-sm text-gray-600 leading-relaxed mb-3">{event.summary}</p>
      )}

      {/* Professions needed */}
      {event.professionsNeeded?.length > 0 && (
        <div className="mb-3">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Professionals needed</p>
          <div className="flex flex-wrap gap-1">
            {event.professionsNeeded.map((p) => (
              <span key={p} className="text-xs bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full">
                {p}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Resources needed */}
      {event.resourcesNeeded?.length > 0 && (
        <div className="mb-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Resources needed</p>
          <div className="flex flex-wrap gap-1">
            {event.resourcesNeeded.map((r) => (
              <span key={r} className="text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">
                {r.replace(/_/g, ' ')}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Affected count */}
      {event.estimatedAffected > 0 && (
        <p className="text-xs text-gray-500 mb-4">
          ~{event.estimatedAffected.toLocaleString()} people affected
        </p>
      )}

      {/* Action buttons */}
      <div className="flex gap-2 flex-wrap mt-auto" onClick={(e) => e.stopPropagation()}>
        <button onClick={openOfferHelp} className="flex-1 min-w-30 text-center text-sm font-semibold bg-orange-500 hover:bg-orange-600 text-white py-2 px-3 rounded-lg transition-colors">
          🙋 Offer Help
        </button>
        <button onClick={openDonate} className="flex-1 min-w-30 text-center text-sm font-bold bg-amber-400 hover:bg-amber-300 text-slate-900 py-2 px-3 rounded-lg transition-colors">
          💛 Donate
        </button>
        {event.sourceUrl && (
          <a href={event.sourceUrl} target="_blank" rel="noopener noreferrer"
            className="text-xs text-gray-400 hover:text-gray-600 self-center ml-auto">
            Source ↗
          </a>
        )}
      </div>
    </div>
  );
}
