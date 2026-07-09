'use client';
import { useEffect, useRef, useState, useMemo } from 'react';
import { news } from '@/lib/api';
import type { NewsEvent } from '@/lib/types';
import NewsEventCard from './NewsEventCard';
import Link from 'next/link';

// ── filter config ────────────────────────────────────────────────────────────

const CRISIS_TYPES = [
  { value: 'NATURAL_DISASTER',     label: 'Natural Disaster',   emoji: '🌊' },
  { value: 'WAR',                  label: 'War / Conflict',     emoji: '⚔️' },
  { value: 'DISEASE_OUTBREAK',     label: 'Disease Outbreak',   emoji: '🦠' },
  { value: 'FAMINE',               label: 'Famine',             emoji: '🌾' },
  { value: 'POLITICAL_INSTABILITY',label: 'Political Crisis',   emoji: '🏛️' },
  { value: 'OTHER',                label: 'Other',              emoji: '🚨' },
];

const SEVERITIES = [
  { value: 'CRITICAL', label: 'Critical', pill: 'bg-red-100 text-red-700 border-red-200' },
  { value: 'HIGH',     label: 'High',     pill: 'bg-orange-100 text-orange-700 border-orange-200' },
  { value: 'MODERATE', label: 'Moderate', pill: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  { value: 'LOW',      label: 'Low',      pill: 'bg-green-100 text-green-700 border-green-200' },
];

const NEEDS = [
  { value: 'MEDICAL_EQUIPMENT',  label: 'Medical Equipment' },
  { value: 'MEDICINE',           label: 'Medicine' },
  { value: 'FOOD',               label: 'Food' },
  { value: 'WATER',              label: 'Water' },
  { value: 'SHELTER',            label: 'Shelter' },
  { value: 'VEHICLE',            label: 'Vehicles' },
  { value: 'POWER_GENERATOR',    label: 'Power / Energy' },
  { value: 'COMMUNICATION_GEAR', label: 'Communications' },
  { value: 'PROTECTIVE_GEAR',    label: 'Protective Gear' },
  { value: 'HEAVY_MACHINERY',    label: 'Heavy Machinery' },
];

const SEVERITY_ORDER: Record<string, number> = { CRITICAL: 4, HIGH: 3, MODERATE: 2, LOW: 1 };
const PAGE_SIZE = 6;
type SortKey = 'newest' | 'severity' | 'affected';

interface Filters { type: string; severity: string; location: string; need: string }
const EMPTY: Filters = { type: '', severity: '', location: '', need: '' };
const activeCount = (f: Filters) => [f.type, f.severity, f.location, f.need].filter(Boolean).length;

// ── component ────────────────────────────────────────────────────────────────

export default function NewsFeedPage() {
  const [events, setEvents]     = useState<NewsEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading]   = useState(true);
  const [filters, setFilters]   = useState<Filters>(EMPTY);
  const [sortBy, setSortBy]     = useState<SortKey>('newest');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [showFilterModal, setShowFilterModal] = useState(false);

  // Restore visibleCount when returning from a crisis page. Declared BEFORE the save
  // effect so React (which runs effects in declaration order) reads sessionStorage here
  // before the save effect overwrites it with the stale PAGE_SIZE initial value.
  // A lazy initializer would fail because Next.js SSR runs it server-side
  // (window undefined → PAGE_SIZE) and React hydration reuses that value.
  useEffect(() => {
    const isReturning = sessionStorage.getItem('feed-return-scroll');
    if (!isReturning) return;
    const saved = sessionStorage.getItem('feed-visible-count');
    if (saved) setVisibleCount(Math.max(PAGE_SIZE, Number(saved)));
  }, []);

  // Keep feed-visible-count in sync so it's available when the user navigates away.
  useEffect(() => {
    sessionStorage.setItem('feed-visible-count', String(visibleCount));
  }, [visibleCount]);

  // Restore scroll after this component's own data has loaded and cards are in the DOM.
  useEffect(() => {
    if (loading) return;
    const saved = sessionStorage.getItem('feed-return-scroll');
    if (!saved) return;
    sessionStorage.removeItem('feed-return-scroll');
    requestAnimationFrame(() => window.scrollTo({ top: Number(saved), behavior: 'instant' }));
  }, [loading]);

  const [atBottom, setAtBottom] = useState(false);
  const newIds       = useRef<Set<string>>(new Set());
  const seenIds      = useRef<Set<string>>(new Set());
  const sentinelRef  = useRef<HTMLDivElement>(null);
  const filtersDidChange = useRef(false);

  // snapshot
  useEffect(() => {
    news.events()
      .then((data) => {
        data.forEach((e) => seenIds.current.add(e.id));
        setEvents(data.slice().reverse());
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // live SSE
  useEffect(() => {
    const es = new EventSource(news.streamUrl());
    es.addEventListener('crisis', (e) => {
      const event: NewsEvent = JSON.parse(e.data);
      if (seenIds.current.has(event.id)) return;
      seenIds.current.add(event.id);
      newIds.current.add(event.id);
      setEvents((prev) => [event, ...prev]);
      setTimeout(() => { newIds.current.delete(event.id); setEvents((p) => [...p]); }, 4000);
    });
    es.onopen  = () => setConnected(true);
    es.onerror = () => setConnected(false);
    return () => es.close();
  }, []);

  const locations = useMemo(() =>
    [...new Set(events.map((e) => e.location).filter((l): l is string => !!l))].sort(),
    [events]
  );

  const displayed = useMemo(() => {
    let r = [...events];
    if (filters.type)     r = r.filter((e) => e.crisisType === filters.type);
    if (filters.severity) r = r.filter((e) => e.severity === filters.severity);
    if (filters.location) r = r.filter((e) => e.location === filters.location);
    if (filters.need)     r = r.filter((e) =>
      e.resourcesNeeded.includes(filters.need) || e.skillsNeeded.includes(filters.need));
    if (sortBy === 'severity') r.sort((a, b) => (SEVERITY_ORDER[b.severity ?? ''] ?? 0) - (SEVERITY_ORDER[a.severity ?? ''] ?? 0));
    if (sortBy === 'affected') r.sort((a, b) => b.estimatedAffected - a.estimatedAffected);
    return r;
  }, [events, filters, sortBy]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setAtBottom(entry.isIntersecting),
      { rootMargin: '0px 0px 200px 0px', threshold: 0 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [loading]);

  useEffect(() => {
    if (!filtersDidChange.current) { filtersDidChange.current = true; return; }
    setVisibleCount(PAGE_SIZE);
    setAtBottom(false);
  }, [filters, sortBy]);

  const toggle = (key: keyof Filters) => (val: string) =>
    setFilters((f) => ({ ...f, [key]: f[key] === val ? '' : val }));

  const numActive = activeCount(filters);

  const hasMore = displayed.length > visibleCount;

  // Rendered both in the desktop sidebar and inside the mobile filter modal —
  // both instances read/write the same filters/sortBy state, so they stay in sync.
  const filterFields = (
    <>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-gray-900 text-sm">Filter & Sort</h3>
        {numActive > 0 && (
          <button onClick={() => setFilters(EMPTY)} className="text-xs text-teal-600 hover:text-teal-800 font-medium">
            Clear {numActive} ×
          </button>
        )}
      </div>

      {/* Sort */}
      <div className="mb-3">
        <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1">Sort by</label>
        <div className="flex gap-1">
          {([['newest','Newest'],['severity','Severity'],['affected','Affected']] as [SortKey,string][]).map(([val, label]) => (
            <button key={val} onClick={() => setSortBy(val)}
              className={`flex-1 text-xs py-1 rounded-lg border font-medium transition-colors ${
                sortBy === val ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-gray-600 border-gray-200 hover:border-teal-300'
              }`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Severity */}
      <div className="mb-3">
        <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1">Severity</label>
        <div className="flex flex-wrap gap-1">
          {SEVERITIES.map(({ value, label, pill }) => (
            <button key={value} onClick={() => toggle('severity')(value)}
              className={`text-xs px-2 py-0.5 rounded-full border font-bold transition-colors ${
                filters.severity === value ? 'bg-teal-600 text-white border-teal-600' : `${pill} hover:opacity-75`
              }`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Crisis type — 2-column grid */}
      <div className="mb-3">
        <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1">Crisis type</label>
        <div className="grid grid-cols-2 gap-1">
          {CRISIS_TYPES.map(({ value, label, emoji }) => (
            <button key={value} onClick={() => toggle('type')(value)}
              className={`flex items-center gap-1.5 text-xs px-2 py-1.5 rounded-lg border text-left transition-colors ${
                filters.type === value
                  ? 'bg-teal-50 border-teal-400 text-teal-700 font-semibold'
                  : 'bg-white border-gray-100 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
              }`}>
              <span className="shrink-0">{emoji}</span>
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Needs */}
      <div className="mb-3">
        <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1">Resource needed</label>
        <select value={filters.need}
          onChange={(e) => setFilters((f) => ({ ...f, need: e.target.value }))}
          className="w-full text-xs border border-gray-200 rounded-lg px-2 py-1.5 text-gray-700 focus:outline-none focus:ring-1 focus:ring-teal-400">
          <option value="">All resources</option>
          {NEEDS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>

      {/* Location */}
      {locations.length > 0 && (
        <div>
          <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1">Country / Region</label>
          <select value={filters.location}
            onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))}
            className="w-full text-xs border border-gray-200 rounded-lg px-2 py-1.5 text-gray-700 focus:outline-none focus:ring-1 focus:ring-teal-400">
            <option value="">All locations</option>
            {locations.map((loc) => <option key={loc} value={loc}>{loc}</option>)}
          </select>
        </div>
      )}
    </>
  );

  return (
    <>
    <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">

      {/* ── Main feed ──────────────────────────────────────────────── */}
      <div className="lg:col-span-2">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-gray-900">AI Crisis Alert Feed</h2>
            <div className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500 animate-pulse' : 'bg-gray-300'}`} />
              <span className="text-xs text-gray-400">{connected ? 'Live' : 'Connecting…'}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilterModal(true)}
              className="lg:hidden flex items-center gap-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 px-3 py-1.5 rounded-full hover:border-teal-300 transition-colors"
            >
              <span>⚙️</span> Filters
              {numActive > 0 && (
                <span className="bg-teal-600 text-white text-[10px] font-bold min-w-4 h-4 px-1 rounded-full flex items-center justify-center">
                  {numActive}
                </span>
              )}
            </button>
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full hidden sm:block">
              {displayed.length}/{events.length} events
            </span>
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1,2,3].map((i) => <div key={i} className="bg-gray-100 rounded-xl h-40 animate-pulse" />)}
          </div>
        ) : displayed.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            {events.length === 0 ? (
              <>
                <p className="text-5xl mb-3">📡</p>
                <p className="font-medium">Monitoring global news feeds</p>
                <p className="text-sm mt-1 text-gray-300">Crisis events appear here as AI detects them</p>
              </>
            ) : (
              <>
                <p className="text-4xl mb-3">🔍</p>
                <p className="font-medium">No events match your filters</p>
                <button onClick={() => setFilters(EMPTY)} className="mt-3 text-sm text-teal-600 hover:underline">
                  Clear all filters
                </button>
              </>
            )}
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {displayed.slice(0, visibleCount).map((event) => (
                <NewsEventCard key={event.id} event={event} isNew={newIds.current.has(event.id)} />
              ))}
            </div>
            {hasMore && (
              <div className={`flex justify-center mt-8 mb-2 transition-all duration-300 ${atBottom ? 'animate-bounce' : 'opacity-30'}`}>
                <button
                  onClick={() => { setVisibleCount((c) => c + PAGE_SIZE); setAtBottom(false); }}
                  className={`relative flex items-center gap-2.5 pl-5 pr-4 py-2.5 rounded-full text-sm font-semibold shadow-xl ring-1 transition-all duration-300 ${
                    atBottom
                      ? 'bg-teal-600 text-white shadow-teal-200 ring-teal-400/40'
                      : 'bg-white/90 backdrop-blur-sm text-gray-600 ring-gray-200/80'
                  }`}
                >
                  {atBottom && (
                    <span className="absolute inset-0 rounded-full bg-teal-400 animate-ping opacity-[0.2]" />
                  )}
                  <span className="relative">Load 6 more</span>
                  <span className={`relative min-w-6 text-center text-xs px-2 py-0.5 rounded-full font-bold ${
                    atBottom ? 'bg-teal-500/80 text-white' : 'bg-gray-100 text-gray-500'
                  }`}>
                    {displayed.length - visibleCount}
                  </span>
                </button>
              </div>
            )}
            <div ref={sentinelRef} className="h-2 mt-2" />
          </>
        )}
      </div>

      {/* ── Sidebar ────────────────────────────────────────────────── */}
      <div className="lg:sticky lg:top-18 lg:h-[calc(100vh-4.5rem)] lg:overflow-y-auto lg:overscroll-contain lg:[&::-webkit-scrollbar]:w-1.5 lg:[&::-webkit-scrollbar-thumb]:rounded-full lg:[&::-webkit-scrollbar-thumb]:bg-gray-200 lg:[&::-webkit-scrollbar-track]:bg-transparent">
        <div className="space-y-3 pt-1 pb-6">

        {/* Filters card — desktop only; mobile uses the "Filters" button + modal above the feed */}
        <div className="hidden lg:block bg-white rounded-xl border border-gray-200 p-3">
          {filterFields}
        </div>

        {/* Quick actions */}
        <div className="bg-white rounded-xl border border-gray-200 p-3">
          <h3 className="font-semibold text-gray-900 text-sm mb-2">Quick actions</h3>
          <div className="grid grid-cols-2 gap-1">
            {[
              { href: '/help-requests?openOnly=true', emoji: '🙋', label: 'Browse needs' },
              { href: '/donate',   emoji: '💛', label: 'Donate' },
              { href: '/register', emoji: '➕', label: 'Join as provider' },
              { href: '/transparency', emoji: '📊', label: 'Transparency' },
            ].map(({ href, emoji, label }) => (
              <Link key={href} href={href}
                className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-teal-600 transition-colors py-1.5 px-2 rounded-lg hover:bg-teal-50 border border-transparent hover:border-teal-100">
                <span>{emoji}</span> {label}
              </Link>
            ))}
          </div>
        </div>

        {/* How it works — compact */}
        <div className="bg-white rounded-xl border border-gray-200 p-3">
          <h3 className="font-semibold text-gray-900 text-sm mb-2">How it works</h3>
          <ol className="space-y-1.5 text-xs text-gray-600">
            {[
              'AI scans global disaster feeds every 15 minutes',
              'Events are classified by type, severity and resources needed',
              'Professionals apply to help; donors pledge support',
              'Coordinators deploy teams and track outcomes',
            ].map((step, i) => (
              <li key={i} className="flex gap-1.5">
                <span className="text-teal-600 font-bold shrink-0">{i + 1}.</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>

        </div>
      </div>

    </div>

    {/* ── Mobile filter modal ── */}
    {showFilterModal && (
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center lg:hidden"
        onClick={() => setShowFilterModal(false)}
      >
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
        <div
          className="relative bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-md max-h-[85vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-3 p-4 border-b border-gray-100 sticky top-0 bg-white">
            <h2 className="text-base font-bold text-gray-900">Filter & Sort</h2>
            <button
              onClick={() => setShowFilterModal(false)}
              className="min-w-11 min-h-11 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="p-4">
            {filterFields}
          </div>
          <div className="sticky bottom-0 bg-white border-t border-gray-100 p-4">
            <button
              onClick={() => setShowFilterModal(false)}
              className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl transition-colors"
            >
              Show {displayed.length} result{displayed.length !== 1 ? 's' : ''}
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
