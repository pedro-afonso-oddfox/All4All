'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Crisis } from '@/lib/types';

const severityRing: Record<string, string> = {
  CRITICAL: 'border-l-red-600',
  HIGH: 'border-l-orange-500',
  MODERATE: 'border-l-yellow-500',
  LOW: 'border-l-green-500',
};

const typeEmoji: Record<string, string> = {
  NATURAL_DISASTER: '🌊', WAR: '⚔️', DISEASE_OUTBREAK: '🦠',
  FAMINE: '🌾', POLITICAL_INSTABILITY: '🏛️', OTHER: '🚨',
};

export default function CrisisCard({ crisis }: { crisis: Crisis }) {
  const router = useRouter();

  function openDetail() {
    sessionStorage.setItem('feed-return-scroll', String(window.scrollY));
    router.push(`/crisis-detail?crisisId=${crisis.id}`);
  }

  return (
    <div
      onClick={openDetail}
      className={`cursor-pointer bg-white rounded-xl border border-gray-200 border-l-4 ${severityRing[crisis.severity] ?? 'border-l-gray-300'} p-4 hover:shadow-md hover:bg-gray-50 transition-all`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xl">{typeEmoji[crisis.type] ?? '🚨'}</span>
          <h3 className="font-semibold text-gray-900 leading-tight">{crisis.name}</h3>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
            Tracked
          </span>
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full
            ${crisis.severity === 'CRITICAL' ? 'bg-red-100 text-red-700' :
              crisis.severity === 'HIGH' ? 'bg-orange-100 text-orange-700' :
              crisis.severity === 'MODERATE' ? 'bg-yellow-100 text-yellow-700' :
              'bg-green-100 text-green-700'}`}>
            {crisis.severity}
          </span>
        </div>
      </div>

      {/* Location pin — links to Explore with this crisis pre-selected */}
      {crisis.location && (
        <Link
          href={`/explore?select=c-${crisis.id}`}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-teal-600 hover:underline mb-2 transition-colors"
        >
          📍 {crisis.location}
        </Link>
      )}

      {crisis.description && (
        <p className="text-sm text-gray-600 line-clamp-2">{crisis.description}</p>
      )}

      <div className="flex items-center justify-between mt-3 text-xs text-gray-400">
        <span>{crisis.type.replace(/_/g, ' ')}</span>
        <div className="flex items-center gap-2">
          {crisis.verified && (
            <span className="flex items-center gap-1 text-teal-600 font-medium">
              ✓ Verified
            </span>
          )}
          {crisis.sourceName && (
            crisis.sourceUrl
              ? <a href={crisis.sourceUrl} target="_blank" rel="noopener noreferrer"
                   onClick={(e) => e.stopPropagation()}
                   className="text-gray-400 hover:text-teal-600 hover:underline transition-colors">
                  {crisis.sourceName} ↗
                </a>
              : <span>{crisis.sourceName}</span>
          )}
          {crisis.startedOn && <span>Since {crisis.startedOn}</span>}
        </div>
      </div>
    </div>
  );
}
