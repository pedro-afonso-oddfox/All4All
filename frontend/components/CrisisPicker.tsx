'use client';
import { useMemo, useState } from 'react';

export interface CrisisOption {
  id: string;
  label: string;
  location: string | null;
  severity: string | null;
  type: string | null;
  trackedId: number | null;
}

export const SEVERITY_ORDER: Record<string, number> = { CRITICAL: 0, HIGH: 1, MODERATE: 2, LOW: 3 };

const CRISIS_TYPES = ['ALL', 'NATURAL_DISASTER', 'WAR', 'DISEASE_OUTBREAK', 'FAMINE', 'POLITICAL_INSTABILITY', 'OTHER'];
const SEVERITIES   = ['ALL', 'CRITICAL', 'HIGH', 'MODERATE', 'LOW'];

export const SEVERITY_COLOR: Record<string, string> = {
  CRITICAL: 'bg-red-100 text-red-700 border-red-200',
  HIGH:     'bg-orange-100 text-orange-700 border-orange-200',
  MODERATE: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  LOW:      'bg-green-100 text-green-700 border-green-200',
};

const TYPE_EMOJI: Record<string, string> = {
  NATURAL_DISASTER: '🌊', WAR: '⚔️', DISEASE_OUTBREAK: '🦠',
  FAMINE: '🌾', POLITICAL_INSTABILITY: '🏛️', OTHER: '🚨',
};

type SortKey = 'severity' | 'name';

interface Props {
  options: CrisisOption[];
  loading: boolean;
  selectedId?: string | null;
  onSelect: (opt: CrisisOption) => void;
}

export default function CrisisPicker({ options, loading, selectedId, onSelect }: Props) {
  const [query, setQuery]                   = useState('');
  const [typeFilter, setTypeFilter]         = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [sortBy, setSortBy]                 = useState<SortKey>('severity');

  const filtered = useMemo(() => {
    let r = [...options];
    if (typeFilter !== 'ALL')    r = r.filter((o) => o.type === typeFilter);
    if (severityFilter !== 'ALL') r = r.filter((o) => o.severity === severityFilter);
    if (query.trim()) {
      const q = query.toLowerCase();
      r = r.filter((o) => o.label.toLowerCase().includes(q) || (o.location ?? '').toLowerCase().includes(q));
    }
    if (sortBy === 'severity') r.sort((a, b) => (SEVERITY_ORDER[a.severity ?? ''] ?? 9) - (SEVERITY_ORDER[b.severity ?? ''] ?? 9));
    if (sortBy === 'name')     r.sort((a, b) => a.label.localeCompare(b.label));
    return r;
  }, [options, query, typeFilter, severityFilter, sortBy]);

  if (loading) return (
    <div className="space-y-2">
      {[1, 2, 3, 4].map((i) => <div key={i} className="h-14 bg-gray-100 rounded-xl animate-pulse" />)}
    </div>
  );

  return (
    <div>
      {/* Search + sort */}
      <div className="flex flex-col sm:flex-row gap-2 mb-3">
        <div className="flex-1 flex items-center border border-gray-200 rounded-lg px-3 py-2 bg-white gap-2 focus-within:ring-2 focus-within:ring-teal-500 transition">
          <span className="text-gray-400 text-sm">🔍</span>
          <input
            type="text"
            placeholder="Search crises and live events…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 min-w-0 text-sm outline-none placeholder-gray-400 bg-transparent"
          />
          {query && (
            <button onClick={() => setQuery('')} className="text-gray-400 hover:text-gray-600 text-lg leading-none p-2 -m-2">×</button>
          )}
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortKey)}
          className="w-full sm:w-auto border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-gray-700 outline-none focus:ring-2 focus:ring-teal-500 shrink-0"
        >
          <option value="severity">By severity</option>
          <option value="name">A – Z</option>
        </select>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="flex items-center gap-1 flex-wrap">
          {SEVERITIES.map((s) => (
            <button key={s} onClick={() => setSeverityFilter(s)}
              className={`text-xs px-2.5 py-1 rounded-full border font-medium transition-colors ${
                severityFilter === s
                  ? 'bg-teal-600 text-white border-teal-600'
                  : s === 'ALL'
                  ? 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                  : `${SEVERITY_COLOR[s] ?? 'bg-gray-100 text-gray-600 border-gray-200'} hover:opacity-80`
              }`}>
              {s === 'ALL' ? 'All severity' : s}
            </button>
          ))}
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-2 py-1 text-xs bg-white text-gray-700 outline-none focus:ring-1 focus:ring-teal-400"
        >
          {CRISIS_TYPES.map((t) => (
            <option key={t} value={t}>{t === 'ALL' ? 'All types' : t.replace(/_/g, ' ')}</option>
          ))}
        </select>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="text-center py-10 text-gray-400">
          <p className="text-3xl mb-2">🔍</p>
          <p className="text-sm">No crises match your search</p>
          <button
            onClick={() => { setQuery(''); setTypeFilter('ALL'); setSeverityFilter('ALL'); }}
            className="mt-2 text-xs text-teal-600 hover:underline"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
          {filtered.map((opt) => {
            const isSelected = opt.id === selectedId;
            return (
              <button
                key={opt.id}
                onClick={() => onSelect(opt)}
                className={`w-full text-left rounded-xl border p-4 transition-all group ${
                  isSelected
                    ? 'bg-teal-50 border-teal-400 shadow-sm'
                    : 'bg-white border-gray-200 hover:border-teal-300 hover:shadow-sm'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl shrink-0">{TYPE_EMOJI[opt.type ?? ''] ?? '🚨'}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <span className={`font-semibold text-sm leading-tight ${isSelected ? 'text-teal-800' : 'text-gray-900 group-hover:text-teal-700'} transition-colors`}>
                        {opt.label}
                      </span>
                      {opt.severity && (
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full border shrink-0 ${SEVERITY_COLOR[opt.severity] ?? 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                          {opt.severity}
                        </span>
                      )}
                      {!opt.trackedId && (
                        <span className="text-xs bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5 rounded-full font-medium shrink-0">
                          Live
                        </span>
                      )}
                    </div>
                    {opt.location && <p className="text-xs text-gray-400">📍 {opt.location}</p>}
                  </div>
                  <span className={`text-xl shrink-0 transition-colors ${isSelected ? 'text-teal-500' : 'text-gray-300 group-hover:text-teal-400'}`}>→</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
