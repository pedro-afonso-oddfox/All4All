'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { crises as crisesApi } from '@/lib/api';
import type { Crisis, NewsEvent } from '@/lib/types';
import AiReportModal from '@/components/AiReportModal';

// ── Types ─────────────────────────────────────────────────────────────────────

type DetailSource =
  | { source: 'crisis'; crisis: Crisis }
  | { source: 'event';  event: NewsEvent };

interface AiBriefSummary {
  situationOverview:  string[];
  humanitarianImpact: string[];
  urgentNeeds:        string[];
  backgroundContext:  string[];
  currentResponse:    string[];
  howToHelp:          string[];
}

interface AiBriefFull {
  situationOverview:  string;
  humanitarianImpact: string;
  urgentNeeds:        string;
  backgroundContext:  string;
  currentResponse:    string;
  howToHelp:          string;
}

const SEVERITY_COLOR: Record<string, string> = {
  CRITICAL: 'bg-red-100 text-red-700 border-red-200',
  HIGH:     'bg-orange-100 text-orange-700 border-orange-200',
  MODERATE: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  LOW:      'bg-green-100 text-green-700 border-green-200',
};

const TYPE_EMOJI: Record<string, string> = {
  NATURAL_DISASTER: '🌊', WAR: '⚔️', DISEASE_OUTBREAK: '🦠',
  FAMINE: '🌾', POLITICAL_INSTABILITY: '🏛️', OTHER: '🚨',
};

const SECTIONS: { key: keyof AiBriefSummary; label: string; icon: string }[] = [
  { key: 'situationOverview',  label: 'Situation Overview',   icon: '📋' },
  { key: 'humanitarianImpact', label: 'Humanitarian Impact',  icon: '👥' },
  { key: 'urgentNeeds',        label: 'Urgent Needs',         icon: '🚨' },
  { key: 'backgroundContext',  label: 'Background & Context', icon: '📖' },
  { key: 'currentResponse',    label: 'Current Response',     icon: '🤝' },
  { key: 'howToHelp',          label: 'How You Can Help',     icon: '💙' },
];

// ── Component ─────────────────────────────────────────────────────────────────

function CrisisDetailInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const [data, setData]     = useState<DetailSource | null>(null);
  const [brief, setBrief]   = useState<AiBriefSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setError]        = useState<string | null>(null);
  const [fullBrief, setFullBrief]     = useState<AiBriefFull | null>(null);
  const [fullLoading, setFullLoading] = useState(false);
  const [showFullModal, setShowFullModal] = useState(false);

  useEffect(() => {
    const crisisId = sp.get('crisisId');

    // Prefer URL param: fetch crisis from API (survives refresh & new-tab)
    if (crisisId) {
      crisesApi.get(Number(crisisId))
        .then((crisis) => {
          const src: DetailSource = { source: 'crisis', crisis };
          setData(src);
          fetchBrief(src);
        })
        .catch(() => router.replace('/'));
      return;
    }

    // Fall back to sessionStorage (used by NewsEventCard which has no single-fetch API)
    const raw = sessionStorage.getItem('crisis-detail-data');
    if (!raw) { router.replace('/'); return; }
    try {
      const parsed = JSON.parse(raw) as DetailSource;
      setData(parsed);
      fetchBrief(parsed);
    } catch {
      router.replace('/');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function buildBriefRequestBody(src: DetailSource) {
    return src.source === 'crisis'
      ? {
          name:               src.crisis.name,
          crisisType:         src.crisis.type,
          severity:           src.crisis.severity,
          location:           src.crisis.location,
          description:        src.crisis.description,
          summary:            null,
          resourcesNeeded:    [],
          professionsNeeded:  [],
          estimatedAffected:  0,
          sourceUrl:          null,
        }
      : {
          name:               src.event.headline,
          crisisType:         src.event.crisisType,
          severity:           src.event.severity,
          location:           src.event.location,
          description:        null,
          summary:            src.event.summary,
          resourcesNeeded:    src.event.resourcesNeeded ?? [],
          professionsNeeded:  src.event.professionsNeeded ?? [],
          estimatedAffected:  src.event.estimatedAffected ?? 0,
          sourceUrl:          src.event.sourceUrl,
        };
  }

  async function fetchBrief(src: DetailSource) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080'}/api/ai/crisis-brief-summary`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(buildBriefRequestBody(src)) }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setBrief(await res.json());
    } catch (e: any) {
      setError('AI brief unavailable — showing available data only.');
    } finally {
      setLoading(false);
    }
  }

  async function openFullReport() {
    if (fullBrief) { setShowFullModal(true); return; }
    if (!data) return;
    setFullLoading(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080'}/api/ai/crisis-brief`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(buildBriefRequestBody(data)) }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setFullBrief(await res.json());
      setShowFullModal(true);
    } catch {
      // leave fullBrief null — button falls back to its normal state, user can retry
    } finally {
      setFullLoading(false);
    }
  }

  if (!data) return null;

  const isCrisis = data.source === 'crisis';
  const name     = isCrisis ? data.crisis.name       : data.event.headline;
  const severity = isCrisis ? data.crisis.severity    : (data.event.severity ?? 'LOW');
  const type     = isCrisis ? data.crisis.type        : (data.event.crisisType ?? 'OTHER');
  const location = isCrisis ? data.crisis.location    : data.event.location;
  const crisisId = isCrisis ? data.crisis.id          : data.event.relatedCrisisId;
  const sourceUrl = isCrisis ? null                   : data.event.sourceUrl;

  const exploreHref = crisisId ? `/explore?select=c-${crisisId}` : '/explore';

  function goDonate() {
    const params = new URLSearchParams();
    if (crisisId) params.set('crisisId', String(crisisId));
    params.set('crisisName', name);
    if (type)     params.set('crisisType', type);
    if (severity) params.set('severity', severity);
    if (location) params.set('location', location);
    router.push(`/donate?${params.toString()}`);
  }

  function goOfferHelp() {
    sessionStorage.setItem('offer-help-data', JSON.stringify({
      crisisId:   crisisId ?? null,
      crisisName: name,
      crisisType: type ?? null,
      severity:   severity ?? null,
      location:   location ?? null,
    }));
    window.location.href = '/offer-help';
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Back to feed */}
      <button
        onClick={() => router.push('/explore')}
        className="text-sm text-gray-500 hover:text-teal-600 mb-6 inline-flex items-center gap-1 transition-colors"
      >
        ← Back to feed
      </button>

      {/* Hero card */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 mb-6">
        <div className="flex flex-wrap items-start gap-3 mb-4">
          <span className="text-3xl">{TYPE_EMOJI[type] ?? '🚨'}</span>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-gray-900 leading-snug">{name}</h1>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${SEVERITY_COLOR[severity] ?? ''}`}>
                {severity}
              </span>
              <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">
                {(type ?? '').replace(/_/g, ' ')}
              </span>
              {!isCrisis && (
                <span className="text-xs bg-green-50 text-green-600 border border-green-200 px-2.5 py-1 rounded-full font-medium">
                  Live Event
                </span>
              )}
              {isCrisis && (
                <span className="text-xs bg-teal-50 text-teal-600 border border-teal-200 px-2.5 py-1 rounded-full font-medium">
                  Tracked Crisis
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-sm text-gray-500 mb-5">
          {location && <span>📍 {location}</span>}
          {isCrisis && data.crisis.startedOn && (
            <span>📅 Since {new Date(data.crisis.startedOn).toLocaleDateString()}</span>
          )}
          {!isCrisis && data.event.estimatedAffected > 0 && (
            <span>👥 ~{data.event.estimatedAffected.toLocaleString()} affected</span>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap gap-3">
          <button onClick={goDonate}
            className="flex-1 min-w-32 text-center bg-amber-400 hover:bg-amber-300 text-slate-900 font-semibold px-4 py-2.5 rounded-xl text-sm transition-colors">
            💛 Donate
          </button>
          <button onClick={goOfferHelp}
            className="flex-1 min-w-32 text-center bg-orange-500 hover:bg-orange-600 text-white font-semibold px-4 py-2.5 rounded-xl text-sm transition-colors">
            🙋 Offer Help
          </button>
          {crisisId && (
            <Link href={exploreHref}
              className="flex-1 min-w-32 text-center border border-gray-200 text-gray-700 hover:bg-gray-50 font-semibold px-4 py-2.5 rounded-xl text-sm transition-colors">
              🌍 View on Map
            </Link>
          )}
          {sourceUrl && (
            <a href={sourceUrl} target="_blank" rel="noopener noreferrer"
              className="flex-1 min-w-32 text-center border border-gray-200 text-gray-700 hover:bg-gray-50 font-semibold px-4 py-2.5 rounded-xl text-sm transition-colors">
              Source ↗
            </a>
          )}
        </div>
      </div>

      {/* AI Brief — only render while loading or when there's actual content */}
      {(loading || brief) && (
        <>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">AI Situation Report</h2>
            <span className="text-xs text-gray-400 flex items-center gap-1">
              <span className={`inline-block w-1.5 h-1.5 rounded-full ${loading ? 'bg-amber-400 animate-pulse' : 'bg-green-400'}`} />
              {loading ? 'Generating…' : 'Powered by Claude'}
            </span>
          </div>

          {loading && !brief ? (
            // Skeleton while waiting for AI
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SECTIONS.map(({ key }) => (
                <div key={key} className="bg-white rounded-xl border border-gray-200 p-5 animate-pulse">
                  <div className="h-3 bg-gray-100 rounded w-1/3 mb-3" />
                  <div className="space-y-2">
                    <div className="h-3 bg-gray-100 rounded w-full" />
                    <div className="h-3 bg-gray-100 rounded w-4/5" />
                    <div className="h-3 bg-gray-100 rounded w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : brief ? (
            <>
              {/* Only render cards that have content */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {SECTIONS.filter(({ key }) => (brief[key]?.length ?? 0) > 0).map(({ key, label, icon }) => (
                  <div key={key} className="bg-white rounded-xl border border-gray-200 p-5">
                    <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                      <span>{icon}</span> {label}
                    </h3>
                    <ul className="text-sm text-gray-700 leading-relaxed space-y-1 list-disc list-inside">
                      {brief[key].map((bullet, i) => <li key={i}>{bullet}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
              <button
                onClick={openFullReport}
                disabled={fullLoading}
                className="mt-4 text-sm font-semibold text-teal-600 hover:text-teal-700 inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {fullLoading ? (
                  <>
                    <span className="w-3 h-3 rounded-full border-2 border-teal-400 border-t-transparent animate-spin inline-block" />
                    Loading full report…
                  </>
                ) : (
                  <>📄 View Full AI Report</>
                )}
              </button>
            </>
          ) : null}
        </>
      )}

      {showFullModal && fullBrief && (
        <AiReportModal
          title="Full AI Situation Report"
          sections={SECTIONS.filter(({ key }) => !!fullBrief[key]?.trim())
            .map(({ key, label, icon }) => ({ key, label, icon, content: fullBrief[key] }))}
          onClose={() => setShowFullModal(false)}
        />
      )}

      {/* Resources & professions tags (from live event) */}
      {!isCrisis && (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.event.resourcesNeeded?.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Resources Needed</h3>
              <div className="flex flex-wrap gap-1.5">
                {data.event.resourcesNeeded.map((r) => (
                  <span key={r} className="text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">
                    {r.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            </div>
          )}
          {data.event.professionsNeeded?.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Professions Needed</h3>
              <div className="flex flex-wrap gap-1.5">
                {data.event.professionsNeeded.map((p) => (
                  <span key={p} className="text-xs bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full">
                    {p}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function CrisisDetailPage() {
  return (
    <Suspense fallback={<div className="max-w-3xl mx-auto px-4 py-20 text-center text-gray-500">Loading…</div>}>
      <CrisisDetailInner />
    </Suspense>
  );
}
