'use client';
import { useEffect, useState } from 'react';
import { crises as crisesApi } from '@/lib/api';
import type { CrisisContacts, ContactOrganization } from '@/lib/types';

const TYPE_META: Record<string, { icon: string; label: string; color: string }> = {
  UN_AGENCY:          { icon: '🇺🇳', label: 'UN Agency',          color: 'bg-blue-50 border-blue-200 text-blue-800' },
  NATIONAL_SOCIETY:   { icon: '🔴', label: 'National Society',    color: 'bg-red-50 border-red-200 text-red-800' },
  INTERNATIONAL_NGO:  { icon: '🌍', label: 'International NGO',   color: 'bg-teal-50 border-teal-200 text-teal-800' },
  GOVERNMENT_CLUSTER: { icon: '🏛️', label: 'Government / Cluster', color: 'bg-gray-50 border-gray-200 text-gray-700' },
};

function OrgCard({ org }: { org: ContactOrganization }) {
  const meta = TYPE_META[org.type] ?? TYPE_META.INTERNATIONAL_NGO;
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 hover:shadow-sm transition-shadow">
      <div className="flex items-start gap-3">
        <span className="text-2xl shrink-0 mt-0.5">{meta.icon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="font-semibold text-gray-900 leading-snug text-sm">{org.name}</h3>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full border shrink-0 ${meta.color}`}>
              {meta.label}
            </span>
          </div>

          {org.role && (
            <p className="text-xs font-medium text-teal-700 mb-1">{org.role}</p>
          )}

          {org.relevance && (
            <p className="text-xs text-gray-600 leading-relaxed mb-3">{org.relevance}</p>
          )}

          <div className="flex flex-wrap gap-2">
            {org.website && (
              <a href={org.website} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-teal-600 hover:text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-full transition-colors font-medium">
                <span>🔗</span> Website
              </a>
            )}
            {org.email && (
              <a href={`mailto:${org.email}`}
                className="inline-flex items-center gap-1 text-xs text-gray-600 hover:text-gray-800 bg-gray-50 border border-gray-200 px-2.5 py-1 rounded-full transition-colors font-medium">
                <span>✉️</span> {org.email}
              </a>
            )}
            {org.phone && (
              <a href={`tel:${org.phone}`}
                className="inline-flex items-center gap-1 text-xs text-gray-600 hover:text-gray-800 bg-gray-50 border border-gray-200 px-2.5 py-1 rounded-full transition-colors font-medium">
                <span>📞</span> {org.phone}
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CrisisContactsPanel({ crisisId }: { crisisId: number }) {
  const [data, setData]       = useState<CrisisContacts | null>(null);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded]   = useState(false);
  const [error, setError]     = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const result = await crisesApi.contacts(crisisId);
      setData(result);
      setLoaded(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load contacts');
    } finally {
      setLoading(false);
    }
  }

  // auto-load on mount
  useEffect(() => { load(); }, [crisisId]);

  if (!loaded && !loading && !error) return null;

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold text-gray-900">Response Organizations</h2>
          {data?.aiPowered && (
            <span className="text-xs text-purple-600 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded-full font-medium">
              AI identified
            </span>
          )}
        </div>
        {loaded && (
          <button onClick={load} disabled={loading}
            className="text-xs text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50">
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        )}
      </div>

      {loading && !data && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-gray-100 rounded-xl h-24 animate-pulse" />
          ))}
          <p className="text-xs text-center text-gray-400 mt-2">
            AI is identifying the right organizations for this crisis…
          </p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
          {error}
          <button onClick={load} className="ml-2 underline hover:no-underline">Retry</button>
        </div>
      )}

      {data && (
        <>
          {data.coordinationNote && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4">
              <p className="text-sm text-blue-800 leading-relaxed">
                <span className="font-semibold">Coordination note: </span>
                {data.coordinationNote}
              </p>
            </div>
          )}

          <div className="space-y-3">
            {data.organizations.map((org, i) => (
              <OrgCard key={i} org={org} />
            ))}
          </div>

          <p className="text-xs text-gray-400 mt-4 text-center">
            {data.aiPowered
              ? 'Organizations identified by AI based on crisis type, location, and UN cluster structure.'
              : 'Static recommendations — AI identification unavailable.'}
            {' '}Always verify contact details on official websites before reaching out.
          </p>
        </>
      )}
    </div>
  );
}
