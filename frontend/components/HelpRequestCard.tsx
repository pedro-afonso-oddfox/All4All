'use client';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import type { HelpRequest } from '@/lib/types';

const urgencyColor: Record<string, string> = {
  CRITICAL: 'text-red-600 bg-red-50 border-red-200',
  HIGH: 'text-orange-600 bg-orange-50 border-orange-200',
  MEDIUM: 'text-yellow-600 bg-yellow-50 border-yellow-200',
  LOW: 'text-green-600 bg-green-50 border-green-200',
};

function MatchBadge({ score }: { score: number }) {
  if (score >= 70) return (
    <span className="shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full bg-teal-100 text-teal-700 border border-teal-200">
      {score}% match
    </span>
  );
  if (score >= 40) return (
    <span className="shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200">
      {score}% match
    </span>
  );
  if (score >= 15) return (
    <span className="shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 border border-gray-200">
      {score}% match
    </span>
  );
  return null;
}

export default function HelpRequestCard({ req, matchScore }: { req: HelpRequest; matchScore?: number }) {
  const { isAuthenticated, hasRole } = useAuth();

  const progress = req.quantityNeeded > 0
    ? Math.min(100, Math.round((req.quantityFulfilled / req.quantityNeeded) * 100))
    : 0;

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2 mb-1">
        <Link href={`/help-requests/${req.id}`} className="font-semibold text-gray-900 leading-tight hover:text-teal-600 transition-colors">
          {req.title}
        </Link>
        <div className="flex items-center gap-1.5 shrink-0">
          {matchScore !== undefined && <MatchBadge score={matchScore} />}
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${urgencyColor[req.urgency] ?? 'text-gray-500 bg-gray-50 border-gray-200'}`}>
            {req.urgency}
          </span>
        </div>
      </div>

      {req.crisisName && (
        <Link href={`/crises/${req.crisisId}`} className="text-xs text-teal-600 hover:underline mb-2 block">
          {req.crisisName}
        </Link>
      )}

      {req.description && (
        <p className="text-sm text-gray-600 line-clamp-2 mb-3">{req.description}</p>
      )}

      {/* Progress bar */}
      <div className="mb-3">
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span>{req.quantityFulfilled}/{req.quantityNeeded} filled</span>
          <span>{progress}%</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-1.5">
          <div className="bg-teal-500 h-1.5 rounded-full transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Skills */}
      {req.requiredSkills?.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {req.requiredSkills.map((s) => (
            <span key={s} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
              {s.replace(/_/g, ' ')}
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        {req.location && <p className="text-xs text-gray-400 min-w-0">📍 {req.location}</p>}

        {req.status === 'OPEN' && isAuthenticated && hasRole('PROVIDER') && (
          <Link
            href={`/help-requests/${req.id}`}
            className="ml-auto shrink-0 whitespace-nowrap text-sm font-semibold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1.5 rounded-lg transition-colors"
          >
            Apply to Help
          </Link>
        )}

        {req.status === 'OPEN' && !isAuthenticated && (
          <Link href="/register" className="ml-auto text-sm font-semibold text-teal-600 hover:underline">
            Sign up to apply →
          </Link>
        )}
      </div>
    </div>
  );
}
