'use client';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { crises as crisesApi, news as newsApi } from '@/lib/api';
import Breadcrumb from '@/components/Breadcrumb';
import BreadcrumbJsonLd from '@/components/BreadcrumbJsonLd';
import { buildFallback } from '@/lib/crisis-contacts';
import type { CrisisContacts, ContactOrganization, Crisis, NewsEvent } from '@/lib/types';
import CrisisPicker, { type CrisisOption, SEVERITY_COLOR } from '@/components/CrisisPicker';

const ORG_TYPE_COLOR: Record<string, string> = {
  UN_AGENCY:          'bg-blue-50 text-blue-700 border-blue-200',
  NATIONAL_SOCIETY:   'bg-red-50 text-red-700 border-red-200',
  INTERNATIONAL_NGO:  'bg-teal-50 text-teal-700 border-teal-200',
  GOVERNMENT_CLUSTER: 'bg-gray-50 text-gray-600 border-gray-200',
};
const ORG_TYPE_LABEL: Record<string, string> = {
  UN_AGENCY: 'UN Agency', NATIONAL_SOCIETY: 'National Society',
  INTERNATIONAL_NGO: 'International NGO', GOVERNMENT_CLUSTER: 'Gov / Cluster',
};

// ── Org card ──────────────────────────────────────────────────────────────────

function OrgCard({ org }: { org: ContactOrganization }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col gap-3 hover:shadow-sm transition-shadow">
      <div>
        <div className="flex items-start gap-2 flex-wrap mb-1">
          <span className="text-sm font-semibold text-gray-900 flex-1 leading-snug">{org.name}</span>
          <span className={`text-xs px-2 py-0.5 rounded-full border font-medium shrink-0 ${ORG_TYPE_COLOR[org.type] ?? ''}`}>
            {ORG_TYPE_LABEL[org.type] ?? org.type}
          </span>
        </div>
        {org.role && <p className="text-xs text-gray-500">{org.role}</p>}
        {org.relevance && <p className="text-xs text-gray-400 italic mt-0.5">{org.relevance}</p>}
      </div>
      <div className="flex items-center gap-3 mt-auto flex-wrap">
        {org.donateUrl && (
          <a href={org.donateUrl} target="_blank" rel="noopener noreferrer"
            className="flex-1 text-center text-sm font-semibold bg-amber-400 hover:bg-amber-300 text-slate-900 py-2 px-3 rounded-lg transition-colors">
            💛 Donate →
          </a>
        )}
        {org.website && (
          <a href={org.website} target="_blank" rel="noopener noreferrer"
            className={`text-xs text-gray-400 hover:text-gray-600 transition-colors shrink-0 ${!org.donateUrl ? 'flex-1 text-center border border-gray-200 py-2 px-3 rounded-lg hover:bg-gray-50 font-medium text-sm' : ''}`}>
            {org.donateUrl ? 'Website ↗' : 'Visit website →'}
          </a>
        )}
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

function DonatePageInner() {
  const sp = useSearchParams();
  const router = useRouter();

  const [crisisList, setCrisisList]   = useState<Crisis[]>([]);
  const [liveEvents, setLiveEvents]   = useState<NewsEvent[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  const [selectedId, setSelectedId]   = useState<string | null>(null);
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const [selectedSeverity, setSelectedSeverity] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [selectedTrackedId, setSelectedTrackedId] = useState<number | null>(null);

  const [contacts, setContacts]           = useState<CrisisContacts | null>(null);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [isFallback, setIsFallback]       = useState(false);
  const [pickerExpanded, setPickerExpanded] = useState(false);

  useEffect(() => {
    Promise.all([crisesApi.list(true), newsApi.events()])
      .then(([tracked, events]) => { setCrisisList(tracked); setLiveEvents(events); })
      .catch(() => {})
      .finally(() => setDataLoading(false));
  }, []);

  // Build unified option list (tracked crises + untracked live events)
  const options = useMemo<CrisisOption[]>(() => {
    const tracked = crisisList.map((c): CrisisOption => ({
      id: `c-${c.id}`,
      label: c.name,
      location: c.location,
      severity: c.severity,
      type: c.type,
      trackedId: c.id,
    }));
    const live = liveEvents
      .filter((e) => e.relatedCrisisId == null)
      .map((e): CrisisOption => ({
        id: `e-${e.id}`,
        label: e.headline,
        location: e.location,
        severity: e.severity,
        type: e.crisisType,
        trackedId: null,
      }));
    return [...tracked, ...live];
  }, [crisisList, liveEvents]);

  // Pre-select from sessionStorage (from news event card) or URL params (from crisis detail page)
  useEffect(() => {
    if (dataLoading) return;

    // 1. Try sessionStorage first
    const raw = sessionStorage.getItem('donate-data');
    sessionStorage.removeItem('donate-data');
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as { crisisId: number | null; crisisName: string; crisisType: string | null; severity: string | null; location: string | null };
        if (parsed.crisisName) {
          const matchedOpt = options.find((o) =>
            (parsed.crisisId != null && o.trackedId === parsed.crisisId) ||
            o.label === parsed.crisisName
          );
          if (matchedOpt) {
            selectOption(matchedOpt);
          } else {
            // Event not yet in options (rare) — synthesize selection
            selectDirect(parsed.crisisId ? `c-${parsed.crisisId}` : `e-${parsed.crisisName}`,
              parsed.crisisName, parsed.severity, parsed.location, parsed.crisisId, parsed.crisisType);
          }
          return;
        }
      } catch {}
    }

    // 2. Try URL params (from /crises/[id] page)
    const crisisId = sp.get('crisisId');
    const crisisName = sp.get('crisisName');
    if (crisisId && crisisName) {
      const id = Number(crisisId);
      const matchedOpt = options.find((o) => o.trackedId === id);
      if (matchedOpt) {
        selectOption(matchedOpt);
      } else {
        selectDirect(`c-${id}`, crisisName, sp.get('severity'), sp.get('location'), id, sp.get('crisisType'));
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataLoading]);

  function selectDirect(id: string, label: string, severity: string | null, location: string | null, trackedId: number | null, crisisType: string | null) {
    setSelectedId(id);
    setSelectedLabel(label);
    setSelectedSeverity(severity);
    setSelectedLocation(location);
    setSelectedTrackedId(trackedId);
    loadContacts(trackedId, crisisType);
  }

  function selectOption(opt: CrisisOption) {
    setSelectedId(opt.id);
    setSelectedLabel(opt.label);
    setSelectedSeverity(opt.severity);
    setSelectedLocation(opt.location);
    setSelectedTrackedId(opt.trackedId);
    loadContacts(opt.trackedId, opt.type ?? null);
  }

  function loadContacts(trackedId: number | null, crisisType: string | null) {
    setContacts(null);
    setIsFallback(false);
    setContactsLoading(true);
    if (trackedId) {
      crisesApi.contacts(trackedId)
        .then(setContacts)
        .catch(() => { setContacts(buildFallback(crisisType)); setIsFallback(true); })
        .finally(() => setContactsLoading(false));
    } else {
      setContacts(buildFallback(crisisType));
      setIsFallback(true);
      setContactsLoading(false);
    }
  }

  function clearSelection() {
    setSelectedId(null);
    setSelectedLabel(null);
    setSelectedSeverity(null);
    setSelectedLocation(null);
    setSelectedTrackedId(null);
    setContacts(null);
    setIsFallback(false);
  }

  const crumbs = selectedLabel
    ? selectedTrackedId
      ? [{ label: 'Explore', href: '/explore' }, { label: selectedLabel, href: `/crises/${selectedTrackedId}` }, { label: 'Donate' }]
      : [{ label: 'Donate', href: '/donate' }, { label: selectedLabel }]
    : [{ label: 'Donate' }];

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <button
        onClick={() => router.push('/explore')}
        className="text-sm text-gray-500 hover:text-teal-600 mb-4 inline-flex items-center gap-1 transition-colors"
      >
        ← Back to feed
      </button>
      <BreadcrumbJsonLd crumbs={crumbs} />
      <Breadcrumb crumbs={crumbs} />

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Donate to a crisis</h1>
        <p className="text-sm text-gray-500">
          Select a crisis below — tracked events and AI-detected live events are both included.
        </p>
      </div>

      {/* ── Crisis picker ── */}
      {!selectedId ? (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 mb-6">
          <CrisisPicker
            options={options}
            loading={dataLoading}
            selectedId={selectedId}
            onSelect={selectOption}
          />
        </div>
      ) : (
        <>
          {/* ── Selected crisis header ── */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 mb-4">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h2 className="text-lg font-bold text-gray-900 flex-1">{selectedLabel}</h2>
              {selectedSeverity && (
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${SEVERITY_COLOR[selectedSeverity] ?? ''}`}>
                  {selectedSeverity}
                </span>
              )}
            </div>
            {selectedLocation && <p className="text-sm text-gray-500 mb-2">📍 {selectedLocation}</p>}
            <button
              onClick={() => setPickerExpanded((v) => !v)}
              className="text-xs text-teal-600 hover:text-teal-800 transition-colors"
            >
              {pickerExpanded ? '▲ Collapse' : '▼ Choose a different crisis'}
            </button>
          </div>

          {/* ── Inline picker (shown when expanded) ── */}
          {pickerExpanded && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 mb-4">
              <CrisisPicker
                options={options}
                loading={dataLoading}
                selectedId={selectedId}
                onSelect={(opt) => { selectOption(opt); setPickerExpanded(false); }}
              />
            </div>
          )}
        </>
      )}

      {/* ── Organization panel (shown once a crisis is selected) ── */}
      {selectedId && (
        <>
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-4 flex items-center gap-3">
            <span className="text-amber-600 text-lg shrink-0">💛</span>
            <p className="text-sm text-amber-800">
              <strong>0% platform fee.</strong> AllForAll never handles money — your donation goes directly to the organisation.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-gray-900">Ways to donate</h2>
              <p className="text-sm text-gray-500 mt-1">
                These organisations are accepting donations. You'll donate directly on their platform — we don't handle any funds.
              </p>
              {isFallback && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3">
                  Showing global humanitarian organisations — specific orgs for this event may not be tracked yet.
                </p>
              )}
            </div>

            {contactsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse" />)}
              </div>
            ) : contacts && contacts.organizations.length > 0 ? (
              <>
                {contacts.coordinationNote && (
                  <p className="text-xs text-teal-700 bg-teal-50 border border-teal-200 rounded-lg px-3 py-2 mb-4">
                    💡 {contacts.coordinationNote}
                  </p>
                )}
                <div className="space-y-3">
                  {contacts.organizations.map((org, i) => <OrgCard key={i} org={org} />)}
                </div>
              </>
            ) : (
              <p className="text-sm text-gray-400 text-center py-8">No organisations found.</p>
            )}

            <div className="mt-6 pt-5 border-t border-gray-100 text-center">
              <p className="text-xs text-gray-400 mb-3">Want to help in other ways?</p>
              <Link href="/offer-help"
                className="text-sm font-semibold text-orange-500 hover:text-orange-700 transition-colors mr-4">
                🙋 Offer your skills
              </Link>
              <Link
                href={selectedTrackedId ? `/crises/${selectedTrackedId}` : '/help-requests'}
                className="text-sm font-semibold text-teal-600 hover:text-teal-800 transition-colors">
                {selectedTrackedId ? 'See all needs for this crisis →' : 'Browse open help requests →'}
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function DonatePage() {
  return (
    <Suspense fallback={<div className="max-w-2xl mx-auto px-4 py-20 text-center text-gray-400">Loading…</div>}>
      <DonatePageInner />
    </Suspense>
  );
}
