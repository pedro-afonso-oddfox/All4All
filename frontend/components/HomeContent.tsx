'use client';
import dynamic from 'next/dynamic';
import { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { crises as crisesApi, news as newsApi } from '@/lib/api';
import type { Crisis, NewsEvent } from '@/lib/types';
import type { GlobePoint } from '@/components/GlobeView';
import { fallbackCoords } from '@/lib/countryCentroids';
import CrisisModal from '@/components/CrisisModal';
import NewsFeedPage from '@/components/NewsFeedPage';

const GlobeView = dynamic(() => import('@/components/GlobeView'), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center">
      <p className="text-gray-500 text-sm animate-pulse">Rendering globe…</p>
    </div>
  ),
});

const SEVERITY_ORDER: Record<string, number> = { CRITICAL: 0, HIGH: 1, MODERATE: 2, LOW: 3 };
const CRISIS_TYPES = ['ALL','NATURAL_DISASTER','WAR','DISEASE_OUTBREAK','FAMINE','POLITICAL_INSTABILITY','OTHER'];
const TYPE_EMOJI: Record<string, string> = {
  NATURAL_DISASTER:'🌊', WAR:'⚔️', DISEASE_OUTBREAK:'🦠', FAMINE:'🌾', POLITICAL_INSTABILITY:'🏛️', OTHER:'🚨',
};

type SelItem =
  | { kind: 'tracked'; crisis: Crisis }
  | { kind: 'live';    event: NewsEvent }
  | null;

type ListItem = {
  id: string; kind: 'tracked' | 'live'; name: string; severity: string;
  type: string; location: string | null; hasCoords: boolean;
  crisis?: Crisis; event?: NewsEvent;
};

// ── Module-level coordinate cache (survives React re-mounts) ──────────────────
const coordCache = new Map<string, { lat: number; lng: number }>();
const CACHE_SK = 'ai-coord-cache-v2';
if (typeof window !== 'undefined') {
  try {
    const raw = sessionStorage.getItem(CACHE_SK);
    if (raw)
      (JSON.parse(raw) as [string, { lat: number; lng: number }][]).forEach(([k, v]) =>
        coordCache.set(k, v)
      );
  } catch {}
}
function persistCoordCache() {
  try { sessionStorage.setItem(CACHE_SK, JSON.stringify([...coordCache.entries()])); } catch {}
}

interface GeoEvent { id: string; headline: string; location: string | null; summary: string | null }

async function aiGeocodeEvents(
  events: GeoEvent[]
): Promise<Map<string, { lat: number; lng: number }>> {
  const result = new Map<string, { lat: number; lng: number }>();

  const needed: GeoEvent[] = [];
  events.forEach((e) => {
    const v = coordCache.get(e.id);
    if (v) result.set(e.id, v);
    else needed.push(e);
  });

  if (!needed.length) return result;

  try {
    const res = await fetch('/api/ai/geocode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: needed }),
    });
    if (!res.ok) throw new Error(`geocode ${res.status}`);

    const data = (await res.json()) as Record<string, { lat: number; lng: number }>;
    Object.entries(data).forEach(([id, coords]) => {
      coordCache.set(id, coords);
      result.set(id, coords);
    });
    persistCoordCache();
  } catch {
    // fall through to the offline fallback below
  }

  // Anything the AI geocoder didn't place (no API key, error, or skipped item) still
  // gets a pin at the centre of the country named in its location/headline. These
  // are not cached, so a later AI answer can replace them with a better position.
  needed.forEach((e) => {
    if (result.has(e.id)) return;
    const fb = fallbackCoords(e.location, e.headline, e.summary);
    if (fb) result.set(e.id, fb);
  });

  return result;
}

export default function HomeContent() {
  return (
    <Suspense fallback={null}>
      <HomeInner />
    </Suspense>
  );
}

function HomeInner() {
  const searchParams = useSearchParams();
  const selectParam  = searchParams.get('select');
  const autoSelected = useRef(false);

  const [view, setView] = useState<'feed' | 'map'>(selectParam ? 'map' : 'feed');

  const [crises, setCrises]   = useState<Crisis[]>([]);
  const [events, setEvents]   = useState<NewsEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery]     = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [selected, setSelected]     = useState<SelItem>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  const [geocodeMap, setGeocodeMap] = useState<Map<string, { lat: number; lng: number }>>(
    () => new Map(coordCache)
  );

  const [geocodingId, setGeocodingId] = useState<string | null>(null);
  const modalTimer    = useRef<ReturnType<typeof setTimeout> | null>(null);
  const allListRef    = useRef<ListItem[]>([]);
  const selectedIdRef = useRef<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [c, e] = await Promise.all([crisesApi.list(), newsApi.events()]);
        setCrises(c);
        setEvents(e);

        const liveEvents = e
          .filter((ev) => ev.relatedCrisisId == null)
          .map((ev) => ({
            id: String(ev.id),
            headline: ev.headline,
            location: ev.location ?? null,
            summary: ev.summary ?? null,
          }));

        // Tracked crises are entered with a country/city in `location` but not always
        // lat/lng — reuse the same AI geocoder that backfills coordinates for live
        // events so these still get a pin (approximate center of the named place).
        const trackedNeedingGeocode = c
          .filter((cr) => cr.status === 'ACTIVE' && (cr.latitude == null || cr.longitude == null) && cr.location)
          .map((cr) => ({
            id: `c-${cr.id}`,
            headline: cr.name,
            location: cr.location,
            summary: cr.description ?? null,
          }));

        const toGeocode = [...liveEvents, ...trackedNeedingGeocode];

        if (toGeocode.length > 0) {
          const coords = await aiGeocodeEvents(toGeocode);
          if (coords.size > 0) {
            setGeocodeMap((prev) => {
              const next = new Map(prev);
              coords.forEach((v, id) => next.set(id, v));
              return next;
            });
          }
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  useEffect(() => {
    fetch('https://ipwho.is/')
      .then((r) => r.json())
      .then((d) => { if (d.success) setUserLocation({ lat: d.latitude, lng: d.longitude }); })
      .catch(() => {});
  }, []);

  useEffect(() => { selectedIdRef.current = selectedId; }, [selectedId]);

  const globePoints = useMemo<GlobePoint[]>(() => {
    const tracked = crises
      .filter((c) => c.status === 'ACTIVE')
      .map((c): GlobePoint | null => {
        if (c.latitude != null && c.longitude != null) {
          return {
            id: `c-${c.id}`, lat: c.latitude, lng: c.longitude,
            name: c.name, severity: c.severity, type: c.type, location: c.location,
          };
        }
        const geo = geocodeMap.get(`c-${c.id}`);
        if (!geo) return null;
        return {
          id: `c-${c.id}`, lat: geo.lat, lng: geo.lng,
          name: c.name, severity: c.severity, type: c.type, location: c.location,
        };
      })
      .filter((p): p is GlobePoint => p != null);

    const live = events
      .filter((e) => e.relatedCrisisId == null && geocodeMap.has(String(e.id)))
      .map((e): GlobePoint => {
        const { lat, lng } = geocodeMap.get(String(e.id))!;
        return {
          id: `e-${e.id}`, lat, lng,
          name: e.headline, severity: e.severity ?? 'LOW',
          type: e.crisisType ?? 'OTHER', location: e.location,
        };
      });

    return [...tracked, ...live];
  }, [crises, events, geocodeMap]);

  const allList = useMemo<ListItem[]>(() => [
    ...crises.filter((c) => c.status === 'ACTIVE').map((c): ListItem => ({
      id: `c-${c.id}`, kind: 'tracked', name: c.name, severity: c.severity,
      type: c.type, location: c.location ?? null,
      hasCoords: (c.latitude != null && c.longitude != null) || geocodeMap.has(`c-${c.id}`), crisis: c,
    })),
    ...events.filter((e) => e.relatedCrisisId == null).map((e): ListItem => ({
      id: `e-${e.id}`, kind: 'live', name: e.headline, severity: e.severity ?? 'LOW',
      type: e.crisisType ?? 'OTHER', location: e.location ?? null,
      hasCoords: geocodeMap.has(String(e.id)), event: e,
    })),
  ], [crises, events, geocodeMap]);

  useEffect(() => { allListRef.current = allList; }, [allList]);

  useEffect(() => {
    if (!selectParam || autoSelected.current || allList.length === 0) return;
    autoSelected.current = true;
    const item = allListRef.current.find((i) => i.id === selectParam);
    if (!item) return;
    setSelectedId(selectParam);
    if (item.kind === 'tracked' && item.crisis) setSelected({ kind: 'tracked', crisis: item.crisis });
    else if (item.kind === 'live' && item.event) setSelected({ kind: 'live', event: item.event });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectParam, allList.length]);

  const filteredList = useMemo(() => {
    let items = allList;
    if (typeFilter !== 'ALL') items = items.filter((i) => i.type === typeFilter);
    if (query.trim()) {
      const q = query.toLowerCase();
      items = items.filter((i) =>
        i.name.toLowerCase().includes(q) || (i.location ?? '').toLowerCase().includes(q)
      );
    }
    return [...items].sort((a, b) => (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9));
  }, [allList, query, typeFilter]);

  async function selectById(id: string) {
    if (modalTimer.current) clearTimeout(modalTimer.current);
    setSelectedId(id);
    selectedIdRef.current = id;

    const item = allListRef.current.find((i) => i.id === id);
    if (!item) return;

    if (item.kind === 'tracked' && item.crisis) {
      modalTimer.current = setTimeout(() => {
        setSelected({ kind: 'tracked', crisis: item.crisis! });
      }, 900);
      return;
    }

    if (item.kind === 'live' && item.event) {
      const event = item.event;
      const eventId = String(event.id);

      if (geocodeMap.has(eventId)) {
        modalTimer.current = setTimeout(() => {
          if (selectedIdRef.current === id) setSelected({ kind: 'live', event });
        }, 950);
        return;
      }

      setGeocodingId(id);
      const coordResult = await aiGeocodeEvents([{
        id: eventId,
        headline: event.headline,
        location: event.location ?? null,
        summary: event.summary ?? null,
      }]);
      const coords = coordResult.get(eventId) ?? null;
      setGeocodingId(null);

      if (selectedIdRef.current !== id) return;

      if (!coords) {
        setSelected({ kind: 'live', event });
        return;
      }

      setGeocodeMap((prev) => {
        if (prev.has(eventId)) return prev;
        const next = new Map(prev);
        next.set(eventId, coords);
        return next;
      });

      modalTimer.current = setTimeout(() => {
        if (selectedIdRef.current === id) setSelected({ kind: 'live', event });
      }, 950);
    }
  }

  function clearSelected() {
    if (modalTimer.current) clearTimeout(modalTimer.current);
    setSelected(null);
    setSelectedId(null);
  }

  return (
    <>
      <CrisisModal selected={selected} onClose={clearSelected} />

      {/* ── View toggle header ── */}
      <div className="max-w-7xl mx-auto px-4 pt-6 flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Active Crises</h1>
          <p className="text-gray-500 mt-0.5 text-sm">
            Tracked crises and AI-detected events from the live news feed.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {view === 'map' && !loading && (
            <span className="text-sm text-gray-400">{globePoints.length} on globe</span>
          )}
          <div className="flex rounded-xl border border-gray-200 overflow-hidden shadow-sm">
            <button
              onClick={() => setView('feed')}
              className={`px-4 py-2 text-sm font-medium flex items-center gap-1.5 transition-colors ${
                view === 'feed' ? 'bg-teal-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              <span>📰</span> Feed
            </button>
            <button
              onClick={() => setView('map')}
              className={`px-4 py-2 text-sm font-medium flex items-center gap-1.5 border-l border-gray-200 transition-colors ${
                view === 'map' ? 'bg-teal-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              <span>🌍</span> Map
            </button>
          </div>
        </div>
      </div>

      {/* ── Content ── */}
      {view === 'feed' ? (
        <NewsFeedPage />
      ) : (
        <div className="max-w-7xl mx-auto px-4 pb-8 mt-6">
          <div className="flex flex-col lg:flex-row gap-5 lg:h-[calc(100vh-220px)] lg:min-h-125">

            {/* ── Globe ── */}
            <div className="h-72 sm:h-96 lg:flex-1 lg:h-[calc(100vh-220px)] rounded-xl border border-gray-200 overflow-hidden bg-linear-to-b from-sky-50 to-blue-100 relative shadow-sm">
              {loading ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-3">
                  <span className="w-8 h-8 rounded-full border-4 border-teal-300 border-t-transparent animate-spin" />
                  <p className="text-sm animate-pulse">Mapping crisis locations…</p>
                </div>
              ) : (
                <GlobeView
                  points={globePoints}
                  selectedId={selectedId}
                  onSelect={(pt) => selectById(pt.id)}
                  userLocation={userLocation}
                />
              )}

              <div className="absolute bottom-3 left-3 pointer-events-none select-none bg-white/80 backdrop-blur-sm rounded-lg px-3 py-2 text-xs text-gray-600 space-y-1 shadow-sm border border-gray-200">
                {([['CRITICAL','bg-red-500'],['HIGH','bg-orange-400'],['MODERATE','bg-yellow-400'],['LOW','bg-green-500']] as const).map(([s,c]) => (
                  <div key={s} className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${c}`} />
                    <span>{s}</span>
                  </div>
                ))}
                <div className="border-t border-gray-200 mt-1 pt-1 text-gray-400 text-[10px]">Click a pin for details</div>
              </div>
            </div>

            {/* ── Sidebar ── */}
            <div className="w-full lg:w-72 xl:w-80 flex flex-col gap-3 lg:overflow-hidden">

              <div className="bg-white rounded-xl border border-gray-200 p-3 space-y-2 shrink-0">
                <div className="flex items-center border border-gray-200 rounded-lg px-3 py-2 gap-2 bg-gray-50 focus-within:ring-2 focus-within:ring-teal-500 transition">
                  <span className="text-gray-400 text-sm">🔍</span>
                  <input
                    type="text"
                    placeholder="Search crises…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="flex-1 text-sm outline-none placeholder-gray-400 bg-transparent"
                  />
                  {query && (
                    <button
                      onClick={() => setQuery('')}
                      aria-label="Clear search"
                      className="text-gray-400 hover:text-gray-600 text-lg leading-none p-2 -m-2"
                    >
                      ×
                    </button>
                  )}
                </div>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-gray-700 outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {CRISIS_TYPES.map((t) => (
                    <option key={t} value={t}>{t === 'ALL' ? 'All types' : t.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 flex-1 overflow-hidden flex flex-col min-h-0 max-h-96 lg:max-h-none">
                <div className="overflow-y-auto flex-1 divide-y divide-gray-100">
                  {loading ? (
                    <div className="py-10 text-center text-gray-400">
                      <p className="text-sm animate-pulse">Loading events…</p>
                    </div>
                  ) : filteredList.length === 0 ? (
                    <div className="py-10 text-center text-gray-400">
                      <p className="text-sm">No crises match your search</p>
                      {(query || typeFilter !== 'ALL') && (
                        <button onClick={() => { setQuery(''); setTypeFilter('ALL'); }} className="mt-2 text-xs text-teal-600 hover:underline">
                          Clear filters
                        </button>
                      )}
                    </div>
                  ) : (
                    filteredList.map((item) => {
                      const isActive = item.id === selectedId;
                      return (
                        <button
                          key={item.id}
                          onClick={() => selectById(item.id)}
                          className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors border-l-2 ${
                            isActive ? 'bg-teal-50 border-l-teal-500' : 'border-l-transparent'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-sm shrink-0">{TYPE_EMOJI[item.type] ?? '🚨'}</span>
                              <span className="text-sm font-medium text-gray-900 truncate">{item.name}</span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${
                                item.severity === 'CRITICAL' ? 'bg-red-100 text-red-700' :
                                item.severity === 'HIGH'     ? 'bg-orange-100 text-orange-700' :
                                item.severity === 'MODERATE' ? 'bg-yellow-100 text-yellow-700' :
                                                                'bg-green-100 text-green-700'
                              }`}>
                                {item.severity === 'CRITICAL' ? 'CRIT' : item.severity}
                              </span>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium border ${
                                item.kind === 'tracked'
                                  ? 'bg-teal-50 text-teal-600 border-teal-200'
                                  : 'bg-green-50 text-green-600 border-green-200'
                              }`}>
                                {item.kind === 'tracked' ? 'Tracked' : 'Live'}
                              </span>
                              {geocodingId === item.id && (
                                <span className="w-3 h-3 rounded-full border-2 border-teal-400 border-t-transparent animate-spin inline-block" />
                              )}
                              {item.kind === 'live' && item.hasCoords && geocodingId !== item.id && (
                                <span className="text-[10px] text-blue-400" title="Plotted on globe">🌐</span>
                              )}
                            </div>
                          </div>
                          {item.location && (
                            <p className="text-xs text-gray-400 mt-0.5 ml-6 truncate">📍 {item.location}</p>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
    </>
  );
}
