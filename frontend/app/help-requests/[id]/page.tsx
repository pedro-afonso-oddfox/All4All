'use client';
import { useEffect, useState } from 'react';
import { useParams, usePathname } from 'next/navigation';
import Link from 'next/link';
import { helpRequests, applications, providers, deployments as deploymentsApi, reviews as reviewsApi, crises as crisesApi } from '@/lib/api';
import { friendlyMessage } from '@/lib/errors';
import { useAuth } from '@/contexts/AuthContext';
import type { HelpRequest, Application, Provider, Deployment, CrisisContacts, ContactOrganization } from '@/lib/types';
import TrustBadge from '@/components/TrustBadge';
import Breadcrumb from '@/components/Breadcrumb';
import BreadcrumbJsonLd from '@/components/BreadcrumbJsonLd';
import AiReportModal from '@/components/AiReportModal';

// ── AI volunteer brief ────────────────────────────────────────────────────────

interface HrBriefSummary {
  roleOverview:    string[];
  skillsRequired:  string[];
  fieldConditions: string[];
  howToPrepare:    string[];
  impact:          string[];
}

interface HrBriefFull {
  roleOverview:    string;
  skillsRequired:  string;
  fieldConditions: string;
  howToPrepare:    string;
  impact:          string;
}

const HR_SECTIONS: { key: keyof HrBriefSummary; label: string; icon: string }[] = [
  { key: 'roleOverview',    label: 'Role Overview',    icon: '📋' },
  { key: 'skillsRequired',  label: 'Skills Required',  icon: '🎯' },
  { key: 'fieldConditions', label: 'Field Conditions', icon: '🏕️' },
  { key: 'howToPrepare',    label: 'How to Prepare',   icon: '🎒' },
  { key: 'impact',          label: 'Your Impact',      icon: '💙' },
];

function buildHrBriefBody(req: HelpRequest) {
  return {
    title:           req.title,
    description:     req.description,
    category:        req.category,
    urgency:         req.urgency,
    location:        req.location,
    requiredSkills:  req.requiredSkills ?? [],
    quantityNeeded:  req.quantityNeeded,
    quantityFulfilled: req.quantityFulfilled,
    crisisName:      req.crisisName,
    crisisType:      null,
  };
}

function AiVolunteerBrief({ req }: { req: HelpRequest }) {
  const [brief, setBrief]     = useState<HrBriefSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [fullBrief, setFullBrief]     = useState<HrBriefFull | null>(null);
  const [fullLoading, setFullLoading] = useState(false);
  const [showFullModal, setShowFullModal] = useState(false);

  useEffect(() => {
    fetch(
      `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080'}/api/ai/help-request-brief-summary`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(buildHrBriefBody(req)) }
    )
      .then((r) => r.ok ? r.json() : null)
      .then((data) => setBrief(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [req.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function openFullReport() {
    if (fullBrief) { setShowFullModal(true); return; }
    setFullLoading(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080'}/api/ai/help-request-brief`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(buildHrBriefBody(req)) }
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

  if (!loading && !brief) return null;

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold text-gray-900">AI Volunteer Brief</h2>
        <span className="text-xs text-gray-400 flex items-center gap-1">
          <span className={`inline-block w-1.5 h-1.5 rounded-full ${loading ? 'bg-amber-400 animate-pulse' : 'bg-green-400'}`} />
          {loading ? 'Generating…' : 'Powered by Claude'}
        </span>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {HR_SECTIONS.map(({ key }) => (
            <div key={key} className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse">
              <div className="h-3 bg-gray-100 rounded w-1/3 mb-3" />
              <div className="space-y-2">
                <div className="h-3 bg-gray-100 rounded w-full" />
                <div className="h-3 bg-gray-100 rounded w-4/5" />
              </div>
            </div>
          ))}
        </div>
      ) : brief ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {HR_SECTIONS.filter(({ key }) => (brief[key]?.length ?? 0) > 0).map(({ key, label, icon }) => (
              <div key={key} className="bg-white rounded-xl border border-gray-200 p-4">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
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
            className="mt-3 text-sm font-semibold text-teal-600 hover:text-teal-700 inline-flex items-center gap-1.5 disabled:opacity-60"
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

      {showFullModal && fullBrief && (
        <AiReportModal
          title="Full AI Volunteer Brief"
          sections={HR_SECTIONS.filter(({ key }) => !!fullBrief[key]?.trim())
            .map(({ key, label, icon }) => ({ key, label, icon, content: fullBrief[key] }))}
          onClose={() => setShowFullModal(false)}
        />
      )}
    </div>
  );
}

// ── small helpers ─────────────────────────────────────────────────────────────

function Stars({ rating, count }: { rating: number; count: number }) {
  return (
    <span className="flex items-center gap-1 text-xs text-gray-500">
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} className={s <= Math.round(rating) ? 'text-amber-400' : 'text-gray-200'}>★</span>
      ))}
      <span>{rating.toFixed(1)}</span>
      {count > 0 && <span className="text-gray-400">({count})</span>}
    </span>
  );
}

const urgencyColor: Record<string, string> = {
  CRITICAL: 'text-red-600 bg-red-50 border-red-200',
  HIGH:     'text-orange-600 bg-orange-50 border-orange-200',
  MEDIUM:   'text-yellow-600 bg-yellow-50 border-yellow-200',
  LOW:      'text-green-600 bg-green-50 border-green-200',
};

const appStatusColor: Record<string, string> = {
  SUBMITTED: 'bg-blue-100 text-blue-700',
  ACCEPTED:  'bg-green-100 text-green-700',
  REJECTED:  'bg-red-100 text-red-700',
  WITHDRAWN: 'bg-gray-100 text-gray-500',
};

const deploymentStatusColor: Record<string, string> = {
  PENDING:   'bg-gray-100 text-gray-600',
  APPROVED:  'bg-blue-100 text-blue-700',
  DEPLOYED:  'bg-orange-100 text-orange-700',
  COMPLETED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-red-100 text-red-700',
};

// next status in the lifecycle
const NEXT_STATUS: Record<string, string> = {
  PENDING:  'APPROVED',
  APPROVED: 'DEPLOYED',
  DEPLOYED: 'COMPLETED',
};
const NEXT_LABEL: Record<string, string> = {
  PENDING:  'Approve',
  APPROVED: 'Mark Deployed',
  DEPLOYED: 'Mark Completed',
};

// ── org picker (shown inside apply form) ─────────────────────────────────────

const ORG_TYPE_LABEL: Record<string, string> = {
  UN_AGENCY:          'UN Agency',
  NATIONAL_SOCIETY:   'National Society',
  INTERNATIONAL_NGO:  'International NGO',
  GOVERNMENT_CLUSTER: 'Gov / Cluster',
};
const ORG_TYPE_COLOR: Record<string, string> = {
  UN_AGENCY:          'bg-blue-50 text-blue-700 border-blue-200',
  NATIONAL_SOCIETY:   'bg-red-50 text-red-700 border-red-200',
  INTERNATIONAL_NGO:  'bg-teal-50 text-teal-700 border-teal-200',
  GOVERNMENT_CLUSTER: 'bg-gray-50 text-gray-600 border-gray-200',
};

function OrgPicker({
  contacts, loading, selected, onChange,
}: {
  contacts: CrisisContacts | null;
  loading: boolean;
  selected: string[];
  onChange: (emails: string[]) => void;
}) {
  if (loading) return (
    <div className="space-y-2">
      {[1, 2, 3].map((i) => <div key={i} className="h-14 bg-gray-100 rounded-lg animate-pulse" />)}
      <p className="text-xs text-gray-400 text-center">Loading response organizations…</p>
    </div>
  );
  if (!contacts || contacts.organizations.length === 0) return null;

  const withEmail = contacts.organizations.filter((o) => o.email);
  const allSelected = withEmail.every((o) => selected.includes(o.email!));

  function toggle(email: string, checked: boolean) {
    onChange(checked ? [...selected, email] : selected.filter((e) => e !== email));
  }

  function toggleAll() {
    onChange(allSelected ? [] : withEmail.map((o) => o.email!));
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="text-sm font-medium text-gray-700">
          Notify organizations
          <span className="text-xs text-gray-400 font-normal ml-1">— choose who receives your offer</span>
        </label>
        {withEmail.length > 1 && (
          <button type="button" onClick={toggleAll}
            className="text-xs text-teal-600 hover:text-teal-800 font-medium">
            {allSelected ? 'Deselect all' : 'Select all'}
          </button>
        )}
      </div>

      <div className="space-y-2">
        {contacts.organizations.map((org: ContactOrganization, i: number) => {
          const hasEmail = !!org.email;
          const isSelected = hasEmail && selected.includes(org.email!);
          return (
            <label key={i} className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
              !hasEmail
                ? 'opacity-50 bg-gray-50 border-gray-200 cursor-not-allowed'
                : isSelected
                  ? 'bg-teal-50 border-teal-300 cursor-pointer'
                  : 'bg-white border-gray-200 hover:border-gray-300 cursor-pointer'
            }`}>
              <input
                type="checkbox"
                disabled={!hasEmail}
                checked={isSelected}
                onChange={(e) => org.email && toggle(org.email, e.target.checked)}
                className="mt-0.5 accent-teal-600 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-gray-900 leading-snug">{org.name}</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded-full border font-medium shrink-0 ${ORG_TYPE_COLOR[org.type] ?? ORG_TYPE_COLOR.INTERNATIONAL_NGO}`}>
                    {ORG_TYPE_LABEL[org.type] ?? org.type}
                  </span>
                </div>
                {org.role && <p className="text-xs text-gray-500 mt-0.5">{org.role}</p>}
                {!hasEmail && org.website && (
                  <a href={org.website} target="_blank" rel="noopener noreferrer"
                    className="text-xs text-teal-600 hover:underline mt-0.5 inline-block">
                    Contact manually via website →
                  </a>
                )}
              </div>
            </label>
          );
        })}
      </div>

      {withEmail.length > 0 && selected.length === 0 && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-2">
          No organizations selected — submitting won't notify anyone automatically.
        </p>
      )}
    </div>
  );
}

// ── review form (shown once deployment is COMPLETED) ─────────────────────────

function ReviewForm({ deploymentId, providerName, onDone }: {
  deploymentId: number;
  providerName: string;
  onDone: () => void;
}) {
  const [rating, setRating] = useState(0);
  const [hover, setHover]   = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (rating === 0) { setError('Please select a star rating'); return; }
    setSubmitting(true);
    setError('');
    try {
      await reviewsApi.create({ deploymentId, rating, comment: comment || undefined });
      onDone();
    } catch (err: unknown) {
      setError(friendlyMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-3 bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-2">
      <p className="text-xs font-semibold text-amber-800">Rate {providerName}</p>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((s) => (
          <button
            key={s} type="button"
            onMouseEnter={() => setHover(s)}
            onMouseLeave={() => setHover(0)}
            onClick={() => setRating(s)}
            className={`text-2xl transition-colors ${s <= (hover || rating) ? 'text-amber-400' : 'text-gray-200'}`}
          >★</button>
        ))}
      </div>
      <textarea
        rows={2}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Optional comment…"
        className="w-full text-xs border border-amber-200 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-amber-400 resize-none"
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
      <button
        type="submit" disabled={submitting}
        className="bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
      >
        {submitting ? 'Submitting…' : 'Submit review'}
      </button>
    </form>
  );
}

// ── applicant card (coordinator view) ────────────────────────────────────────

function ApplicantCard({
  app, provider, deployment,
  onStatus, onDeploy, onDeploymentStatus, onReviewDone,
  actionLoading, deployLoading, deploymentLoading, reviewedIds,
}: {
  app: Application;
  provider: Provider | undefined;
  deployment: Deployment | undefined;
  onStatus: (appId: number, status: string) => void;
  onDeploy: (app: Application) => void;
  onDeploymentStatus: (depId: number, status: string) => void;
  onReviewDone: () => void;
  actionLoading: number | null;
  deployLoading: number | null;
  deploymentLoading: number | null;
  reviewedIds: Set<number>;
}) {
  const nextStatus = deployment ? NEXT_STATUS[deployment.status] : null;
  const reviewed = deployment ? reviewedIds.has(deployment.id) : false;

  return (
    <div className="border border-gray-200 rounded-lg p-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <Link href={`/providers/${app.providerId}`} className="font-semibold text-gray-900 hover:text-teal-600 transition-colors">
            {app.providerName}
          </Link>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <TrustBadge providerId={app.providerId} variant="compact" />
            {provider && provider.ratingCount > 0 && (
              <Stars rating={provider.ratingAvg} count={provider.ratingCount} />
            )}
            <span className="text-xs text-gray-400">Availability: {app.proposedCapacity} day{app.proposedCapacity !== 1 ? 's' : ''}</span>
          </div>
        </div>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${appStatusColor[app.status] ?? 'bg-gray-100 text-gray-500'}`}>
          {app.status}
        </span>
      </div>

      {/* Application message */}
      {app.message && (
        <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3 mb-3">{app.message}</p>
      )}

      {/* Accept / reject */}
      {app.status === 'SUBMITTED' && (
        <div className="flex gap-2">
          <button onClick={() => onStatus(app.id, 'ACCEPTED')} disabled={actionLoading === app.id}
            className="bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors">
            Accept
          </button>
          <button onClick={() => onStatus(app.id, 'REJECTED')} disabled={actionLoading === app.id}
            className="bg-red-100 hover:bg-red-200 disabled:opacity-50 text-red-700 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors">
            Reject
          </button>
        </div>
      )}

      {/* Deploy button (once accepted, no deployment yet) */}
      {app.status === 'ACCEPTED' && !deployment && (
        <button onClick={() => onDeploy(app)} disabled={deployLoading === app.id}
          className="bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors">
          {deployLoading === app.id ? 'Deploying…' : 'Deploy provider'}
        </button>
      )}

      {/* Deployment lifecycle */}
      {deployment && (
        <div className="mt-3 border-t border-gray-100 pt-3">
          <div className="flex items-center gap-2 mb-2">
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${deploymentStatusColor[deployment.status] ?? 'bg-gray-100 text-gray-600'}`}>
              {deployment.status}
            </span>
            {deployment.deployedAt && (
              <span className="text-xs text-gray-400">
                Deployed {new Date(deployment.deployedAt).toLocaleDateString()}
              </span>
            )}
            {deployment.completedAt && (
              <span className="text-xs text-gray-400">
                · Completed {new Date(deployment.completedAt).toLocaleDateString()}
              </span>
            )}
          </div>

          {nextStatus && (
            <button
              onClick={() => onDeploymentStatus(deployment.id, nextStatus)}
              disabled={deploymentLoading === deployment.id}
              className="bg-teal-50 hover:bg-teal-100 disabled:opacity-50 text-teal-700 border border-teal-300 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
            >
              {deploymentLoading === deployment.id ? '…' : NEXT_LABEL[deployment.status]}
            </button>
          )}

          {deployment.status === 'COMPLETED' && !reviewed && (
            <ReviewForm
              deploymentId={deployment.id}
              providerName={app.providerName}
              onDone={onReviewDone}
            />
          )}

          {deployment.status === 'COMPLETED' && reviewed && (
            <p className="text-xs text-green-600 mt-2 font-medium">✓ Review submitted</p>
          )}
        </div>
      )}
    </div>
  );
}

// ── page ─────────────────────────────────────────────────────────────────────

export default function HelpRequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const pathname = usePathname();
  const { isAuthenticated, hasRole } = useAuth();

  const [req,         setReq]         = useState<HelpRequest | null>(null);
  const [apps,        setApps]        = useState<Application[]>([]);
  const [providerMap, setProviderMap] = useState<Record<number, Provider>>({});
  const [depMap,      setDepMap]      = useState<Record<number, Deployment>>({}); // keyed by providerId
  const [reviewedIds, setReviewedIds] = useState<Set<number>>(new Set());
  const [loading,     setLoading]     = useState(true);

  const [applyForm,  setApplyForm]  = useState({ message: '', proposedCapacity: 1 });
  const [applying,   setApplying]   = useState(false);
  const [applied,    setApplied]    = useState(false);
  const [applyError, setApplyError] = useState('');

  const [contacts,         setContacts]         = useState<CrisisContacts | null>(null);
  const [contactsLoading,  setContactsLoading]  = useState(false);
  const [selectedOrgEmails, setSelectedOrgEmails] = useState<string[]>([]);

  const [actionLoading,     setActionLoading]     = useState<number | null>(null);
  const [deployLoading,     setDeployLoading]     = useState<number | null>(null);
  const [deploymentLoading, setDeploymentLoading] = useState<number | null>(null);

  // load help request
  useEffect(() => {
    helpRequests.get(Number(id))
      .then(setReq)
      .catch(() => setReq(null))
      .finally(() => setLoading(false));
  }, [id]);

  // load crisis contacts for the org-picker (provider only, when crisis is linked)
  useEffect(() => {
    if (!req?.crisisId || !hasRole('PROVIDER')) return;
    setContactsLoading(true);
    crisesApi.contacts(req.crisisId)
      .then((c) => {
        setContacts(c);
        // pre-select all orgs that have an email address
        setSelectedOrgEmails(c.organizations.filter((o) => o.email).map((o) => o.email!));
      })
      .catch(() => {})
      .finally(() => setContactsLoading(false));
  }, [req?.crisisId, hasRole]);

  // load applications + provider profiles + deployments (coordinator only)
  useEffect(() => {
    if (!req || !hasRole('COORDINATOR', 'ADMIN')) return;

    applications.forRequest(req.id).then((list) => {
      setApps(list);
      const pids = [...new Set(list.map((a) => a.providerId))];
      Promise.all(pids.map((pid) => providers.get(pid)))
        .then((profiles) => {
          const map: Record<number, Provider> = {};
          profiles.forEach((p) => { map[p.id] = p; });
          setProviderMap(map);
        })
        .catch(() => {});
    }).catch(() => {});

    deploymentsApi.byHelpRequest(req.id).then((deps) => {
      const map: Record<number, Deployment> = {};
      deps.forEach((d) => { if (d.providerId) map[d.providerId] = d; });
      setDepMap(map);
    }).catch(() => {});
  }, [req, hasRole]);

  // ── handlers ──────────────────────────────────────────────────────────────

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    setApplying(true); setApplyError('');
    try {
      await applications.apply(Number(id), {
        ...applyForm,
        selectedOrgEmails: selectedOrgEmails.length > 0 ? selectedOrgEmails : undefined,
      });
      setApplied(true);
    } catch (err: unknown) {
      setApplyError(friendlyMessage(err));
    } finally { setApplying(false); }
  }

  async function handleAppStatus(appId: number, status: string) {
    setActionLoading(appId);
    try {
      const updated = await applications.updateStatus(appId, status);
      setApps((prev) => prev.map((a) => (a.id === appId ? updated : a)));
    } catch {} finally { setActionLoading(null); }
  }

  async function handleDeploy(app: Application) {
    if (!req) return;
    setDeployLoading(app.id);
    try {
      const dep = await deploymentsApi.create(req.id, app.providerId);
      setDepMap((prev) => ({ ...prev, [app.providerId]: dep }));
    } catch {} finally { setDeployLoading(null); }
  }

  async function handleDeploymentStatus(depId: number, status: string) {
    setDeploymentLoading(depId);
    try {
      const updated = await deploymentsApi.updateStatus(depId, status);
      if (updated.providerId) {
        setDepMap((prev) => ({ ...prev, [updated.providerId!]: updated }));
      }
    } catch {} finally { setDeploymentLoading(null); }
  }

  function handleReviewDone(depId: number) {
    setReviewedIds((prev) => new Set([...prev, depId]));
  }

  // ── render ────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 space-y-4">
        <div className="h-8 bg-gray-100 rounded animate-pulse" />
        <div className="h-48 bg-gray-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!req) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-gray-400">
        <p className="text-5xl mb-3">❓</p>
        <p className="font-medium">Help request not found</p>
        <Link href="/help-requests" className="mt-4 inline-block text-teal-600 hover:underline">← Back to needs</Link>
      </div>
    );
  }

  const progress = req.quantityNeeded > 0
    ? Math.min(100, Math.round((req.quantityFulfilled / req.quantityNeeded) * 100))
    : 0;

  const crumbs = [
    ...(req.crisisId
      ? [
          { label: 'Explore', href: '/explore' },
          { label: req.crisisName ?? 'Crisis', href: `/crises/${req.crisisId}` },
        ]
      : [{ label: 'Help Requests', href: '/help-requests' }]
    ),
    { label: req.title },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <BreadcrumbJsonLd crumbs={crumbs} />
      <Breadcrumb crumbs={crumbs} />

      {/* Main info card */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <div className="flex flex-wrap items-start gap-3 mb-3">
          <h1 className="text-2xl font-bold text-gray-900 flex-1">{req.title}</h1>
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${urgencyColor[req.urgency] ?? 'text-gray-500 bg-gray-50 border-gray-200'}`}>
            {req.urgency}
          </span>
          <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-medium">
            {req.status.replace(/_/g, ' ')}
          </span>
        </div>

        {req.crisisName && (
          <Link href={`/crises/${req.crisisId}`} className="text-sm text-teal-600 hover:underline mb-2 block">
            Crisis: {req.crisisName}
          </Link>
        )}

        <div className="flex flex-wrap gap-2 mb-4">
          <span className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full text-xs font-medium">
            {req.category.replace(/_/g, ' ')}
          </span>
          {req.location && <span className="text-sm text-gray-500">📍 {req.location}</span>}
        </div>

        {req.description && (
          <p className="text-gray-700 leading-relaxed mb-5">{req.description}</p>
        )}

        {req.requiredSkills?.length > 0 && (
          <div className="mb-5">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Required skills</p>
            <div className="flex flex-wrap gap-1.5">
              {req.requiredSkills.map((s) => (
                <span key={s} className="text-xs bg-teal-50 text-teal-700 border border-teal-200 px-2 py-0.5 rounded-full">
                  {s.replace(/_/g, ' ')}
                </span>
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>{req.quantityFulfilled} of {req.quantityNeeded} positions filled</span>
            <span>{progress}%</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2">
            <div className="bg-teal-500 h-2 rounded-full transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      {/* AI volunteer brief */}
      <AiVolunteerBrief req={req} />

      {/* Apply — providers only */}
      {req.status === 'OPEN' && isAuthenticated && hasRole('PROVIDER') && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Apply to help</h2>
          {applied ? (
            <div className="text-center py-6">
              <p className="text-3xl mb-2">✅</p>
              <p className="font-semibold text-gray-900">Application submitted!</p>
              <p className="text-sm text-gray-500 mt-1">The coordinator will review your application and get back to you.</p>
              <Link href="/dashboard" className="mt-4 inline-block text-teal-600 hover:underline text-sm">View my applications →</Link>
            </div>
          ) : (
            <form onSubmit={handleApply} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Why are you the right person to help? *</label>
                <textarea required rows={4} value={applyForm.message}
                  onChange={(e) => setApplyForm((f) => ({ ...f, message: e.target.value }))}
                  placeholder="Describe your experience, relevant skills, and how you can contribute…"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">How many positions can you fill?</label>
                <input type="number" min={1} max={req.quantityNeeded - req.quantityFulfilled || 1}
                  value={applyForm.proposedCapacity}
                  onChange={(e) => setApplyForm((f) => ({ ...f, proposedCapacity: Number(e.target.value) }))}
                  className="w-32 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
              {req.crisisId && (
                <OrgPicker
                  contacts={contacts}
                  loading={contactsLoading}
                  selected={selectedOrgEmails}
                  onChange={setSelectedOrgEmails}
                />
              )}
              {applyError && <p className="text-sm text-red-600">{applyError}</p>}
              <button type="submit" disabled={applying}
                className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition-colors">
                {applying ? 'Submitting…' : 'Submit application'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Guest CTA */}
      {req.status === 'OPEN' && !isAuthenticated && (
        <div className="bg-teal-50 border border-teal-200 rounded-xl p-5 mb-6 text-center">
          <p className="font-medium text-teal-800 mb-3">Want to help with this?</p>
          <div className="flex gap-3 justify-center">
            <Link href={`/register?returnTo=${encodeURIComponent(pathname)}`} className="bg-orange-500 text-white font-semibold px-5 py-2 rounded-full text-sm hover:bg-orange-600 transition-colors">
              Join as a provider
            </Link>
            <Link href={`/login?returnTo=${encodeURIComponent(pathname)}`} className="border border-teal-400 text-teal-700 font-semibold px-5 py-2 rounded-full text-sm hover:bg-teal-100 transition-colors">
              Sign in
            </Link>
          </div>
        </div>
      )}

      {/* Coordinator applicant management */}
      {hasRole('COORDINATOR', 'ADMIN') && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Applicants ({apps.length})</h2>
          {apps.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <p className="text-3xl mb-2">📭</p>
              <p className="text-sm">No applications yet — share this link to attract helpers.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {apps.map((app) => (
                <ApplicantCard
                  key={app.id}
                  app={app}
                  provider={providerMap[app.providerId]}
                  deployment={depMap[app.providerId]}
                  onStatus={handleAppStatus}
                  onDeploy={handleDeploy}
                  onDeploymentStatus={handleDeploymentStatus}
                  onReviewDone={() => depMap[app.providerId] && handleReviewDone(depMap[app.providerId].id)}
                  actionLoading={actionLoading}
                  deployLoading={deployLoading}
                  deploymentLoading={deploymentLoading}
                  reviewedIds={reviewedIds}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
