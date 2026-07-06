'use client';
import { useEffect, useRef, useState, useMemo } from 'react';
import { news } from '@/lib/api';
import type { NewsEvent } from '@/lib/types';
import NewsEventCard from './NewsEventCard';

const CRISIS_TYPES: { value: string; label: string; emoji: string }[] = [
  { value: 'NATURAL_DISASTER', label: 'Natural Disaster', emoji: '🌊' },
  { value: 'WAR',              label: 'War / Conflict',   emoji: '⚔️' },
  { value: 'DISEASE_OUTBREAK', label: 'Disease Outbreak', emoji: '🦠' },
  { value: 'FAMINE',           label: 'Famine',           emoji: '🌾' },
  { value: 'POLITICAL_INSTABILITY', label: 'Political',  emoji: '🏛️' },
  { value: 'OTHER',            label: 'Other',            emoji: '🚨' },
];

const SEVERITIES: { value: string; label: string; color: string }[] = [
  { value: 'CRITICAL', label: 'Critical', color: 'bg-red-100 text-red-700 border-red-300' },
  { value: 'HIGH',     label: 'High',     color: 'bg-orange-100 text-orange-700 border-orange-300' },
  { value: 'MODERATE', label: 'Moderate', color: 'bg-yellow-100 text-yellow-700 border-yellow-300' },
  { value: 'LOW',      label: 'Low',      color: 'bg-green-100 text-green-700 border-green-300' },
];

const NEEDS: { value: string; label: string }[] = [
  { value: 'MEDICAL_EQUIPMENT', label: 'Medical Equipment' },
  { value: 'MEDICINE',          label: 'Medicine' },
  { value: 'FOOD',              label: 'Food' },
  { value: 'WATER',             label: 'Water' },
  { value: 'SHELTER',           label: 'Shelter' },
  { value: 'VEHICLE',           label: 'Vehicles' },
  { value: 'POWER_GENERATOR',   label: 'Power / Energy' },
  { value: 'COMMUNICATION_GEAR', label: 'Communications' },
  { value: 'PROTECTIVE_GEAR',   label: 'Protective Gear' },
  { value: 'HEAVY_MACHINERY',   label: 'Heavy Machinery' },
];

const SEVERITY_ORDER: Record<string, number> = { CRITICAL: 4, HIGH: 3, MODERATE: 2, LOW: 1 };

type SortKey = 'newest' | 'severity' | 'affected';

interface Filters {
  type: string;
  severity: string;
  location: string;
  need: string;
}

const EMPTY_FILTERS: Filters = { type: '', severity: '', location: '', need: '' };

function activeCount(f: Filters) {
  return [f.type, f.severity, f.location, f.need].filter(Boolean).length;
}

export default function NewsStream() {
  const [events, setEvents] = useState<NewsEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [sortBy, setSortBy] = useState<SortKey>('newest');
  const newIds = useRef<Set<string>>(new Set());
  const seenIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    news.events()
      .then((data) => {
        data.forEach((e) => seenIds.current.add(e.id));
        setEvents(data.slice().reverse());
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    const es = new EventSource(news.streamUrl());
    es.addEventListener('crisis', (e) => {
      const event: NewsEvent = JSON.parse(e.data);
      if (seenIds.current.has(event.id)) return; // already in snapshot replay
      seenIds.current.add(event.id);
      newIds.current.add(event.id);
      setEvents((prev) => [event, ...prev]);
      setTimeout(() => {
        newIds.current.delete(event.id);
        setEvents((prev) => [...prev]);
      }, 4000);
    });
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    return () => es.close();
  }, []);

  // Unique locations from current events (non-null, sorted)
  const locations = useMemo(() =>
    [...new Set(events.map((e) => e.location).filter((l): l is string => !!l))].sort(),
    [events]
  );

  const displayed = useMemo(() => {
    let result = [...events];

    if (filters.type)     result = result.filter((e) => e.crisisType === filters.type);
    if (filters.severity) result = result.filter((e) => e.severity === filters.severity);
    if (filters.location) result = result.filter((e) => e.location === filters.location);
    if (filters.need)     result = result.filter((e) =>
      e.resourcesNeeded.includes(filters.need) || e.skillsNeeded.includes(filters.need));

    if (sortBy === 'severity') {
      result.sort((a, b) => (SEVERITY_ORDER[b.severity ?? ''] ?? 0) - (SEVERITY_ORDER[a.severity ?? ''] ?? 0));
    } else if (sortBy === 'affected') {
      result.sort((a, b) => b.estimatedAffected - a.estimatedAffected);
    }

    return result;
  }, [events, filters, sortBy]);

  const set = (key: keyof Filters) => (val: string) =>
    setFilters((f) => ({ ...f, [key]: f[key] === val ? '' : val }));

  const numActive = activeCount(filters);

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => <div key={i} className="bg-gray-100 rounded-xl h-40 animate-pulse" />)}
      </div>
    );
  }

  return (
    <div>
      {/* Status bar */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
          <span className="text-xs text-gray-500">
            {connected ? 'Live — AI crisis alerts' : 'Connecting…'}
          </span>
          {events.length > 0 && (
            <span className="text-xs text-gray-400">
              · {displayed.length}/{events.length} events
            </span>
          )}
        </div>
        {numActive > 0 && (
          <button
            onClick={() => setFilters(EMPTY_FILTERS)}
            className="text-xs text-teal-600 hover:text-teal-800 font-medium"
          >
            Clear {numActive} filter{numActive > 1 ? 's' : ''} ×
          </button>
        )}
      </div>

      {/* Filter + sort bar */}
      <div className="bg-white border border-gray-200 rounded-xl p-3 mb-4 space-y-3">
        {/* Row 1: type pills */}
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Crisis type</p>
          <div className="flex flex-wrap gap-1.5">
            {CRISIS_TYPES.map(({ value, label, emoji }) => (
              <button
                key={value}
                onClick={() => set('type')(value)}
                className={`text-xs px-2.5 py-1 rounded-full border font-medium transition-colors ${
                  filters.type === value
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-teal-400 hover:text-teal-600'
                }`}
              >
                {emoji} {label}
              </button>
            ))}
          </div>
        </div>

        {/* Row 2: severity pills */}
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Severity</p>
          <div className="flex flex-wrap gap-1.5">
            {SEVERITIES.map(({ value, label, color }) => (
              <button
                key={value}
                onClick={() => set('severity')(value)}
                className={`text-xs px-2.5 py-1 rounded-full border font-bold transition-colors ${
                  filters.severity === value
                    ? 'bg-teal-600 text-white border-teal-600'
                    : `${color} hover:opacity-80`
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Row 3: needs + location + sort */}
        <div className="flex flex-wrap gap-2 items-center">
          <div className="flex-1 min-w-36">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Needs</p>
            <select
              value={filters.need}
              onChange={(e) => setFilters((f) => ({ ...f, need: e.target.value }))}
              className="w-full text-xs border border-gray-200 rounded-lg px-2 py-1.5 text-gray-700 focus:outline-none focus:ring-1 focus:ring-teal-400"
            >
              <option value="">All needs</option>
              {NEEDS.map(({ value, label }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          {locations.length > 0 && (
            <div className="flex-1 min-w-36">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Country / Region</p>
              <select
                value={filters.location}
                onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))}
                className="w-full text-xs border border-gray-200 rounded-lg px-2 py-1.5 text-gray-700 focus:outline-none focus:ring-1 focus:ring-teal-400"
              >
                <option value="">All locations</option>
                {locations.map((loc) => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex-1 min-w-36">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Sort by</p>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="w-full text-xs border border-gray-200 rounded-lg px-2 py-1.5 text-gray-700 focus:outline-none focus:ring-1 focus:ring-teal-400"
            >
              <option value="newest">Newest first</option>
              <option value="severity">Most severe</option>
              <option value="affected">Most affected</option>
            </select>
          </div>
        </div>
      </div>

      {/* Events */}
      {displayed.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          {events.length === 0 ? (
            <>
              <p className="text-5xl mb-3">📡</p>
              <p className="font-medium">Monitoring global news feeds</p>
              <p className="text-sm mt-1">Crisis events will appear here as they are detected</p>
            </>
          ) : (
            <>
              <p className="text-4xl mb-3">🔍</p>
              <p className="font-medium">No events match your filters</p>
              <button
                onClick={() => setFilters(EMPTY_FILTERS)}
                className="mt-3 text-sm text-teal-600 hover:underline"
              >
                Clear filters
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {displayed.map((event) => (
            <NewsEventCard key={event.id} event={event} isNew={newIds.current.has(event.id)} />
          ))}
        </div>
      )}
    </div>
  );
}
