'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { crises as crisesApi, providers as providersApi, news as newsApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { friendlyMessage } from '@/lib/errors';
import { buildFallback } from '@/lib/crisis-contacts';
import type { Crisis, CrisisContacts, ContactOrganization, NewsEvent } from '@/lib/types';
import Breadcrumb from '@/components/Breadcrumb';
import SkillPicker from '@/components/SkillPicker';
import CrisisPicker, { type CrisisOption, SEVERITY_COLOR } from '@/components/CrisisPicker';

// ── Styling helpers ───────────────────────────────────────────────────────────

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
// ── Org picker ────────────────────────────────────────────────────────────────

function OrgPicker({ contacts, loading, selected, onChange, isFallback }: {
  contacts: CrisisContacts | null;
  loading: boolean;
  selected: string[];
  onChange: (emails: string[]) => void;
  isFallback?: boolean;
}) {
  if (loading) return (
    <div className="space-y-2">
      {[1, 2, 3].map((i) => <div key={i} className="h-14 bg-gray-100 rounded-lg animate-pulse" />)}
    </div>
  );
  if (!contacts || contacts.organizations.length === 0) return null;

  const withEmail = contacts.organizations.filter((o) => o.email);
  const allSelected = withEmail.length > 0 && withEmail.every((o) => selected.includes(o.email!));

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div>
          <label className="text-sm font-medium text-gray-700">
            Notify organizations
            <span className="text-xs text-gray-400 font-normal ml-1">— who should receive your offer</span>
          </label>
          {isFallback && (
            <p className="text-xs text-gray-400 mt-0.5">
              Showing global humanitarian organizations — no specific orgs found for this event yet.
            </p>
          )}
        </div>
        {withEmail.length > 1 && (
          <button type="button" onClick={() => onChange(allSelected ? [] : withEmail.map((o) => o.email!))}
            className="text-xs text-teal-600 hover:text-teal-800 font-medium shrink-0 ml-3">
            {allSelected ? 'Deselect all' : 'Select all'}
          </button>
        )}
      </div>

      {contacts.coordinationNote && (
        <p className="text-xs text-teal-700 bg-teal-50 border border-teal-200 rounded-lg px-3 py-2 mb-3">
          💡 {contacts.coordinationNote}
        </p>
      )}

      <div className="space-y-2">
        {contacts.organizations.map((org: ContactOrganization, i: number) => {
          const hasEmail = !!org.email;
          const isSelected = hasEmail && selected.includes(org.email!);
          return (
            <label key={i} className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
              !hasEmail ? 'opacity-50 bg-gray-50 border-gray-200 cursor-not-allowed'
                : isSelected ? 'bg-teal-50 border-teal-300 cursor-pointer'
                : 'bg-white border-gray-200 hover:border-gray-300 cursor-pointer'
            }`}>
              <input type="checkbox" disabled={!hasEmail} checked={isSelected}
                onChange={(e) => org.email && onChange(
                  e.target.checked ? [...selected, org.email!] : selected.filter((x) => x !== org.email)
                )}
                className="mt-0.5 accent-teal-600 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-gray-900">{org.name}</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded-full border font-medium shrink-0 ${ORG_TYPE_COLOR[org.type] ?? ''}`}>
                    {ORG_TYPE_LABEL[org.type] ?? org.type}
                  </span>
                </div>
                {org.role && <p className="text-xs text-gray-500 mt-0.5">{org.role}</p>}
                {org.relevance && <p className="text-xs text-gray-400 mt-0.5 italic">{org.relevance}</p>}
                {!hasEmail && org.website && (
                  <a href={org.website} target="_blank" rel="noopener noreferrer"
                    className="text-xs text-teal-600 hover:underline mt-0.5 inline-block">
                    Contact via website →
                  </a>
                )}
              </div>
            </label>
          );
        })}
      </div>

      {withEmail.length > 0 && selected.length === 0 && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-2">
          No organizations selected — submitting won't send notifications automatically.
        </p>
      )}
    </div>
  );
}

// ── Availability picker ───────────────────────────────────────────────────────

function AvailabilityPicker({
  fullAvailability, onFullChange, dateFrom, onDateFromChange, dateTo, onDateToChange,
}: {
  fullAvailability: boolean;
  onFullChange: (v: boolean) => void;
  dateFrom: string;
  onDateFromChange: (v: string) => void;
  dateTo: string;
  onDateToChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="flex items-center gap-2 mb-3 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={fullAvailability}
          onChange={(e) => onFullChange(e.target.checked)}
          className="accent-teal-600"
        />
        <span className="text-sm font-medium text-gray-700">Full availability — no end date</span>
      </label>
      {!fullAvailability && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Available from</label>
            <input
              type="date"
              required={!fullAvailability}
              value={dateFrom}
              onChange={(e) => onDateFromChange(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Available until</label>
            <input
              type="date"
              required={!fullAvailability}
              value={dateTo}
              min={dateFrom}
              onChange={(e) => onDateToChange(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ── Types ─────────────────────────────────────────────────────────────────────

interface OfferData {
  crisisId: number | null;
  crisisName: string;
  crisisType: string | null;
  severity: string | null;
  location: string | null;
}

type OfferType = 'INDIVIDUAL' | 'TEAM';

// ── Page ──────────────────────────────────────────────────────────────────────

export default function OfferHelpPage() {
  const router   = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, authLoaded, fullName } = useAuth();

  const [data, setData]               = useState<OfferData | null>(null);
  const [contacts, setContacts]       = useState<CrisisContacts | null>(null);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [isFallback, setIsFallback]   = useState(false);
  const [selectedOrgEmails, setSelectedOrgEmails] = useState<string[]>([]);

  // Crisis picker state (used when arriving without a pre-selected crisis)
  const [pickCrises, setPickCrises]   = useState<Crisis[]>([]);
  const [pickEvents, setPickEvents]   = useState<NewsEvent[]>([]);
  const [pickLoading, setPickLoading] = useState(false);

  const pickOptions = useMemo<CrisisOption[]>(() => [
    ...pickCrises.map((c): CrisisOption => ({
      id: `c-${c.id}`, label: c.name, location: c.location,
      severity: c.severity, type: c.type, trackedId: c.id,
    })),
    ...pickEvents.filter((e) => e.relatedCrisisId == null).map((e): CrisisOption => ({
      id: `e-${e.id}`, label: e.headline, location: e.location,
      severity: e.severity, type: e.crisisType, trackedId: null,
    })),
  ], [pickCrises, pickEvents]);

  const [offerType, setOfferType]     = useState<OfferType>('INDIVIDUAL');

  const [skills, setSkills] = useState<string[]>([]);

  const [indForm, setIndForm] = useState({
    name: '', message: '', hoursPerDay: 8, location: '', fullAvailability: true, dateFrom: '', dateTo: '',
  });
  const [teamForm, setTeamForm] = useState({
    teamName: '', teamSize: 2, averageAge: 30, message: '', hoursPerDay: 8,
    location: '', fullAvailability: true, dateFrom: '', dateTo: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted]   = useState(false);
  const [error, setError]           = useState('');

  function loadContactsFor(d: OfferData) {
    if (d.crisisId) {
      setContactsLoading(true);
      crisesApi.contacts(d.crisisId)
        .then((c) => {
          setContacts(c);
          setSelectedOrgEmails(c.organizations.filter((o) => o.email).map((o) => o.email!));
        })
        .catch(() => {
          const fb = buildFallback(d.crisisType);
          setContacts(fb);
          setIsFallback(true);
          setSelectedOrgEmails(fb.organizations.filter((o) => o.email).map((o) => o.email!));
        })
        .finally(() => setContactsLoading(false));
    } else {
      const fb = buildFallback(d.crisisType);
      setContacts(fb);
      setIsFallback(true);
      setSelectedOrgEmails(fb.organizations.filter((o) => o.email).map((o) => o.email!));
    }
  }

  // Read crisis context from sessionStorage if set by a card or event click
  useEffect(() => {
    const raw = sessionStorage.getItem('offer-help-data');
    if (!raw) return; // no pre-selection — user will pick from the list
    try {
      const parsed = JSON.parse(raw) as OfferData;
      setData(parsed);
      loadContactsFor(parsed);
    } catch {
      // ignore corrupt sessionStorage
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load picker options when authenticated and no crisis has been selected yet
  useEffect(() => {
    if (!authLoaded || !isAuthenticated || data) return;
    setPickLoading(true);
    Promise.all([crisesApi.list(true), newsApi.events()])
      .then(([c, e]) => { setPickCrises(c); setPickEvents(e); })
      .finally(() => setPickLoading(false));
  }, [authLoaded, isAuthenticated, data]);

  // Pre-fill skills from provider profile
  useEffect(() => {
    providersApi.me()
      .then((p) => { if (p.skills?.length) setSkills(p.skills); })
      .catch(() => {});
  }, []);

  // Pre-fill name from auth when it loads
  useEffect(() => {
    if (fullName) setIndForm((f) => ({ ...f, name: f.name || fullName }));
  }, [fullName]);

  if (!authLoaded) return null;

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <p className="text-4xl mb-3">🔒</p>
        <p className="font-semibold text-gray-900 mb-1">Sign in to offer help</p>
        <p className="text-sm text-gray-500 mb-6">
          Create an account or sign in to send your volunteer offer to the response organizations.
        </p>
        <div className="flex gap-3 justify-center">
          <Link href={`/register?returnTo=${encodeURIComponent(pathname)}`}
            className="bg-orange-500 hover:bg-orange-600 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors">
            Join as a provider
          </Link>
          <Link href={`/login?returnTo=${encodeURIComponent(pathname)}`}
            className="border border-gray-200 text-gray-700 hover:bg-gray-50 font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  // Crisis picker — shown when authenticated but no crisis has been selected yet
  if (!data) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Breadcrumb crumbs={[{ label: 'Explore', href: '/explore' }, { label: 'Offer Help' }]} />
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Offer your skills</h1>
        <p className="text-gray-500 mb-6">Choose which crisis you'd like to help with.</p>
        <CrisisPicker
          options={pickOptions}
          loading={pickLoading}
          onSelect={(opt) => {
            const d: OfferData = {
              crisisId: opt.trackedId,
              crisisName: opt.label,
              crisisType: opt.type ?? null,
              severity: opt.severity ?? null,
              location: opt.location ?? null,
            };
            setData(d);
            loadContactsFor(d);
          }}
        />
      </div>
    );
  }

  async function handleSubmit(evt: React.FormEvent) {
    if (!data) return;
    evt.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const isTeam = offerType === 'TEAM';

      const availability = isTeam
        ? (teamForm.fullAvailability ? 'FULL' : `${teamForm.dateFrom} to ${teamForm.dateTo}`)
        : (indForm.fullAvailability ? 'FULL' : `${indForm.dateFrom} to ${indForm.dateTo}`);

      const body = {
        offerType,
        message: isTeam ? teamForm.message : indForm.message,
        skills,
        capacity: isTeam ? teamForm.teamSize : 1,
        selectedOrgEmails,
        hoursPerDay: isTeam ? teamForm.hoursPerDay : indForm.hoursPerDay,
        availability,
        location: isTeam ? teamForm.location : indForm.location,
        ...(isTeam ? {
          teamName: teamForm.teamName,
          teamSize: teamForm.teamSize,
          averageAge: teamForm.averageAge,
        } : {
          name: indForm.name,
        }),
        crisisName:     data.crisisName,
        crisisType:     data.crisisType,
        severity:       data.severity,
        crisisLocation: data.location,
      };

      if (data.crisisId) {
        await crisesApi.volunteer(data.crisisId, body);
      } else {
        await crisesApi.volunteerDirect(body);
      }
      sessionStorage.removeItem('offer-help-data');
      setSubmitted(true);
    } catch (err: unknown) {
      setError(friendlyMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <p className="text-5xl mb-4">✅</p>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Offer submitted!</h1>
        <p className="text-gray-500 mb-1">
          Your {offerType === 'TEAM' ? "team's offer" : 'offer'} to help with <strong>{data.crisisName}</strong> has been sent.
        </p>
        {selectedOrgEmails.length > 0 && (
          <p className="text-sm text-gray-400 mb-6">
            {selectedOrgEmails.length} organization{selectedOrgEmails.length > 1 ? 's' : ''} will review your offer and contact you directly.
          </p>
        )}
        <div className="flex gap-3 justify-center">
          <button onClick={() => router.back()}
            className="border border-gray-200 text-gray-700 hover:bg-gray-50 font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors">
            ← Back
          </button>
          <Link href="/help-requests"
            className="bg-orange-500 hover:bg-orange-600 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors">
            Browse open needs
          </Link>
        </div>
      </div>
    );
  }

  const setInd = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setIndForm((f) => ({ ...f, [field]: e.target.value }));
  const setTeam = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setTeamForm((f) => ({ ...f, [field]: e.target.value }));

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <button
        onClick={() => router.push('/explore')}
        className="text-sm text-gray-500 hover:text-teal-600 mb-4 inline-flex items-center gap-1 transition-colors"
      >
        ← Back to feed
      </button>
      <Breadcrumb crumbs={[
        { label: 'Explore', href: '/explore' },
        ...(data.crisisId ? [{ label: data.crisisName, href: `/crises/${data.crisisId}` }] : [{ label: data.crisisName }]),
        { label: 'Offer Help' },
      ]} />

      {/* Crisis header */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 mb-6">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <h1 className="text-xl font-bold text-gray-900 flex-1">{data.crisisName}</h1>
          {data.severity && (
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${SEVERITY_COLOR[data.severity] ?? ''}`}>
              {data.severity}
            </span>
          )}
        </div>
        {data.location && <p className="text-sm text-gray-500">📍 {data.location}</p>}
        <button
          type="button"
          onClick={() => {
            setData(null);
            setContacts(null);
            setSelectedOrgEmails([]);
            setIsFallback(false);
            sessionStorage.removeItem('offer-help-data');
          }}
          className="text-xs text-teal-600 hover:text-teal-800 mt-2 transition-colors"
        >
          ← Choose a different crisis
        </button>
      </div>

      {/* Individual / Team toggle */}
      <div className="flex gap-3 mb-6">
        {(['INDIVIDUAL', 'TEAM'] as OfferType[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setOfferType(t)}
            className={`flex-1 py-3 rounded-xl border-2 font-semibold text-sm transition-all ${
              offerType === t
                ? 'border-teal-500 bg-teal-50 text-teal-700 shadow-sm'
                : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
            }`}
          >
            {t === 'INDIVIDUAL' ? '🙋 Individual' : '👥 Team'}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-5">

        {/* ── INDIVIDUAL fields ── */}
        {offerType === 'INDIVIDUAL' && (
          <>
            <h2 className="text-lg font-bold text-gray-900">Your individual offer</h2>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Your name *</label>
              <input required value={indForm.name} onChange={setInd('name')}
                placeholder="Full name"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">How can you help? *</label>
              <textarea required rows={4} value={indForm.message} onChange={setInd('message')}
                placeholder="Describe your experience, what you can contribute, and how to reach you…"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Skills</label>
              <SkillPicker skills={skills} onChange={setSkills} />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Hours per day</label>
              <input type="number" min={1} max={24} value={indForm.hoursPerDay}
                onChange={(e) => setIndForm((f) => ({ ...f, hoursPerDay: Number(e.target.value) }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Current location</label>
              <input value={indForm.location} onChange={setInd('location')}
                placeholder="City, Country"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Availability</label>
              <AvailabilityPicker
                fullAvailability={indForm.fullAvailability}
                onFullChange={(v) => setIndForm((f) => ({ ...f, fullAvailability: v }))}
                dateFrom={indForm.dateFrom}
                onDateFromChange={(v) => setIndForm((f) => ({ ...f, dateFrom: v }))}
                dateTo={indForm.dateTo}
                onDateToChange={(v) => setIndForm((f) => ({ ...f, dateTo: v }))}
              />
            </div>
          </>
        )}

        {/* ── TEAM fields ── */}
        {offerType === 'TEAM' && (
          <>
            <h2 className="text-lg font-bold text-gray-900">Your team offer</h2>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Team name *</label>
              <input required value={teamForm.teamName} onChange={setTeam('teamName')}
                placeholder="e.g. Red Cross Field Unit 7"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Team size (persons) *</label>
                <input required type="number" min={2} value={teamForm.teamSize}
                  onChange={(e) => setTeamForm((f) => ({ ...f, teamSize: Number(e.target.value) }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Average age</label>
                <input type="number" min={18} max={90} value={teamForm.averageAge}
                  onChange={(e) => setTeamForm((f) => ({ ...f, averageAge: Number(e.target.value) }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">What can your team do? *</label>
              <textarea required rows={4} value={teamForm.message} onChange={setTeam('message')}
                placeholder="Describe your team's expertise, past deployments, and what you can contribute…"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Team skills</label>
              <SkillPicker skills={skills} onChange={setSkills} />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Hours per day</label>
              <input type="number" min={1} max={24} value={teamForm.hoursPerDay}
                onChange={(e) => setTeamForm((f) => ({ ...f, hoursPerDay: Number(e.target.value) }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Team base / current location</label>
              <input value={teamForm.location} onChange={setTeam('location')}
                placeholder="City, Country"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Availability</label>
              <AvailabilityPicker
                fullAvailability={teamForm.fullAvailability}
                onFullChange={(v) => setTeamForm((f) => ({ ...f, fullAvailability: v }))}
                dateFrom={teamForm.dateFrom}
                onDateFromChange={(v) => setTeamForm((f) => ({ ...f, dateFrom: v }))}
                dateTo={teamForm.dateTo}
                onDateToChange={(v) => setTeamForm((f) => ({ ...f, dateTo: v }))}
              />
            </div>
          </>
        )}

        {/* ── Organization notification picker (both modes) ── */}
        <div className="border-t border-gray-100 pt-5">
          <OrgPicker
            contacts={contacts}
            loading={contactsLoading}
            selected={selectedOrgEmails}
            onChange={setSelectedOrgEmails}
            isFallback={isFallback}
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={submitting}
          className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl transition-colors">
          {submitting ? 'Sending…' : offerType === 'TEAM' ? 'Submit team offer' : 'Submit offer'}
        </button>
      </form>
    </div>
  );
}
