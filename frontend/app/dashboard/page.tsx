'use client';
import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { applications, donations, providers, helpRequests, crises as crisesApi } from '@/lib/api';
import type { Application, Donation, Provider, HelpRequest, Crisis } from '@/lib/types';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

function computeMatchScore(provider: Provider, req: HelpRequest): number {
  const reqSkills = req.requiredSkills ?? [];
  const skillMatches = reqSkills.filter((s) => provider.skills.includes(s)).length;
  const categoryMatch = provider.categories.includes(req.category);
  const skillScore = reqSkills.length > 0 ? (skillMatches / reqSkills.length) * 70 : 0;
  return Math.round(skillScore + (categoryMatch ? 30 : 0));
}

const SEVERITY_ORDER: Record<string, number> = { CRITICAL: 0, HIGH: 1, MODERATE: 2, LOW: 3 };
const URGENCY_DOT: Record<string, string> = {
  CRITICAL: 'bg-red-500', HIGH: 'bg-orange-500', MEDIUM: 'bg-yellow-500', LOW: 'bg-green-500',
};
const SEVERITY_COLOR: Record<string, string> = {
  CRITICAL: 'bg-red-100 text-red-700', HIGH: 'bg-orange-100 text-orange-700',
  MODERATE: 'bg-yellow-100 text-yellow-700', LOW: 'bg-green-100 text-green-700',
};

export default function DashboardPage() {
  const { isAuthenticated, fullName, role, userId } = useAuth();
  const router = useRouter();

  const [myApplications, setMyApplications]   = useState<Application[]>([]);
  const [myDonations, setMyDonations]          = useState<Donation[]>([]);
  const [myProfile, setMyProfile]              = useState<Provider | null | 'loading'>('loading');
  const [myRequests, setMyRequests]            = useState<HelpRequest[]>([]);
  const [recommendedRequests, setRecommendedRequests] = useState<Array<HelpRequest & { matchScore: number }>>([]);
  const [suggestedCrises, setSuggestedCrises]  = useState<Array<Crisis & { alreadySupported: boolean }>>([]);

  useEffect(() => {
    if (!isAuthenticated) { router.push('/login'); return; }
    if (role === 'PROVIDER') {
      applications.mine().then(setMyApplications).catch(() => {});
      providers.me().then(setMyProfile).catch(() => setMyProfile(null));
    }
    if (role === 'DONOR') {
      Promise.all([donations.mine(), crisesApi.list(true)]).then(([myDons, activeCrises]) => {
        setMyDonations(myDons);
        const donatedIds = new Set(myDons.map((d) => d.crisisId).filter(Boolean) as number[]);
        const sorted = [...activeCrises]
          .sort((a, b) => {
            const aPriority = donatedIds.has(a.id) ? 0 : 1;
            const bPriority = donatedIds.has(b.id) ? 0 : 1;
            if (aPriority !== bPriority) return aPriority - bPriority;
            return (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9);
          })
          .slice(0, 3)
          .map((c) => ({ ...c, alreadySupported: donatedIds.has(c.id) }));
        setSuggestedCrises(sorted);
      }).catch(() => {});
    }
    if (role === 'COORDINATOR' || role === 'ADMIN' || role === 'REQUESTER') {
      helpRequests.list().then((all) => {
        setMyRequests(all.filter((r) => r.requesterId === userId));
      }).catch(() => {});
    }
  }, [isAuthenticated, role, userId, router]);

  useEffect(() => {
    if (role !== 'PROVIDER' || !myProfile || myProfile === 'loading') return;
    helpRequests.list({ openOnly: true }).then((all) => {
      const scored = all
        .map((r) => ({ ...r, matchScore: computeMatchScore(myProfile as Provider, r) }))
        .filter((r) => r.matchScore > 0)
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, 3);
      setRecommendedRequests(scored);
    }).catch(() => {});
  }, [role, myProfile]);

  if (!isAuthenticated) return null;

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      SUBMITTED: 'bg-blue-100 text-blue-700',
      ACCEPTED: 'bg-green-100 text-green-700',
      REJECTED: 'bg-red-100 text-red-700',
      WITHDRAWN: 'bg-gray-100 text-gray-500',
      PLEDGED: 'bg-blue-100 text-blue-700',
      RECEIVED: 'bg-green-100 text-green-700',
      ALLOCATED: 'bg-purple-100 text-purple-700',
      DISTRIBUTED: 'bg-teal-100 text-teal-700',
      CANCELLED: 'bg-red-100 text-red-700',
    };
    return (
      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${colors[status] ?? 'bg-gray-100 text-gray-500'}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Welcome back, {fullName} · <span className="text-teal-600 font-medium">{role}</span></p>
      </div>

      {/* Provider profile setup prompt */}
      {role === 'PROVIDER' && myProfile === null && (
        <div className="mb-6 bg-orange-50 border border-orange-200 rounded-xl p-4 flex items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-orange-800">Complete your provider profile</p>
            <p className="text-sm text-orange-700 mt-0.5">
              Coordinators can't see who you are until your profile is set up. It only takes a minute.
            </p>
          </div>
          <Link
            href="/profile/setup"
            className="shrink-0 bg-orange-500 hover:bg-orange-600 text-white font-semibold px-4 py-2 rounded-lg text-sm transition-colors"
          >
            Set up profile
          </Link>
        </div>
      )}

      {/* Quick actions by role */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {role === 'PROVIDER' && (
          <>
            <Link href="/help-requests?openOnly=true"
              className="bg-teal-50 border border-teal-200 rounded-xl p-4 text-center hover:bg-teal-100 transition-colors">
              <p className="text-2xl mb-1">🙋</p>
              <p className="text-sm font-semibold text-teal-700">Browse needs</p>
            </Link>
            <Link href="/explore"
              className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-center hover:bg-gray-100 transition-colors">
              <p className="text-2xl mb-1">🌍</p>
              <p className="text-sm font-semibold text-gray-700">Explore crises</p>
            </Link>
          </>
        )}
        {(role === 'COORDINATOR' || role === 'ADMIN') && (
          <>
            <Link href="/help-requests/new"
              className="bg-teal-50 border border-teal-200 rounded-xl p-4 text-center hover:bg-teal-100 transition-colors">
              <p className="text-2xl mb-1">📋</p>
              <p className="text-sm font-semibold text-teal-700">Post need</p>
            </Link>
            <Link href="/explore"
              className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-center hover:bg-gray-100 transition-colors">
              <p className="text-2xl mb-1">🌍</p>
              <p className="text-sm font-semibold text-gray-700">All crises</p>
            </Link>
          </>
        )}
        {role === 'REQUESTER' && (
          <Link href="/help-requests/new"
            className="bg-teal-50 border border-teal-200 rounded-xl p-4 text-center hover:bg-teal-100 transition-colors">
            <p className="text-2xl mb-1">📋</p>
            <p className="text-sm font-semibold text-teal-700">Post a need</p>
          </Link>
        )}
        <Link href="/donate"
          className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center hover:bg-amber-100 transition-colors">
          <p className="text-2xl mb-1">💛</p>
          <p className="text-sm font-semibold text-amber-700">Donate</p>
        </Link>
        <Link href="/explore"
          className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-center hover:bg-blue-100 transition-colors">
          <p className="text-2xl mb-1">📡</p>
          <p className="text-sm font-semibold text-blue-700">Current Crises</p>
        </Link>
        <Link href="/settings"
          className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-center hover:bg-gray-100 transition-colors">
          <p className="text-2xl mb-1">⚙️</p>
          <p className="text-sm font-semibold text-gray-700">Settings</p>
        </Link>
      </div>

      {/* Provider — AI-matched recommendations */}
      {role === 'PROVIDER' && recommendedRequests.length > 0 && (
        <section className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Recommended for you</h2>
            <span className="text-xs text-teal-600 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-full font-medium">
              AI-matched
            </span>
          </div>
          <div className="space-y-3">
            {recommendedRequests.map((r) => (
              <Link
                key={r.id}
                href={`/help-requests/${r.id}`}
                className="bg-white rounded-xl border border-teal-200 p-4 flex items-center gap-3 hover:shadow-sm transition-shadow"
              >
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${URGENCY_DOT[r.urgency] ?? 'bg-gray-300'}`} />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{r.title}</p>
                  {r.crisisName && <p className="text-xs text-teal-600 truncate">{r.crisisName}</p>}
                  {r.requiredSkills?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {r.requiredSkills.slice(0, 3).map((s) => (
                        <span key={s} className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-full">
                          {s.replace(/_/g, ' ')}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <span className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full border ${
                  r.matchScore >= 70
                    ? 'bg-teal-100 text-teal-700 border-teal-200'
                    : r.matchScore >= 40
                    ? 'bg-amber-100 text-amber-700 border-amber-200'
                    : 'bg-gray-100 text-gray-500 border-gray-200'
                }`}>
                  {r.matchScore}% match
                </span>
              </Link>
            ))}
          </div>
          <Link href="/help-requests?openOnly=true" className="mt-3 inline-block text-sm text-teal-600 hover:underline">
            See all open needs →
          </Link>
        </section>
      )}

      {/* Provider — my applications */}
      {role === 'PROVIDER' && (
        <section>
          <h2 className="text-lg font-bold text-gray-900 mb-4">My applications</h2>
          {myApplications.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-400">
              <p className="text-3xl mb-2">📭</p>
              <p>You haven't applied to any help requests yet</p>
              <Link href="/help-requests?openOnly=true" className="mt-3 inline-block text-teal-600 hover:underline text-sm">
                Browse open needs →
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {myApplications.map((app) => (
                <div key={app.id} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-gray-900">Help Request #{app.helpRequestId}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{app.message?.slice(0, 80)}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {statusBadge(app.status)}
                    <Link href={`/help-requests/${app.helpRequestId}`}
                      className="text-xs text-gray-400 hover:text-gray-600">
                      View
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Coordinator / Requester — my help requests */}
      {(role === 'COORDINATOR' || role === 'ADMIN' || role === 'REQUESTER') && (
        <section className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">My help requests</h2>
            <Link href="/help-requests/new" className="text-sm text-teal-600 hover:underline font-medium">+ Post new</Link>
          </div>
          {myRequests.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-400">
              <p className="text-3xl mb-2">📋</p>
              <p>No help requests posted yet</p>
              <Link href="/help-requests/new" className="mt-3 inline-block text-teal-600 hover:underline text-sm">
                Post your first request →
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {myRequests.map((r) => {
                const progress = r.quantityNeeded > 0
                  ? Math.min(100, Math.round((r.quantityFulfilled / r.quantityNeeded) * 100))
                  : 0;
                const urgencyDot: Record<string, string> = {
                  CRITICAL: 'bg-red-500', HIGH: 'bg-orange-500',
                  MEDIUM: 'bg-yellow-500', LOW: 'bg-green-500',
                };
                return (
                  <Link key={r.id} href={`/help-requests/${r.id}`}
                    className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-4 hover:shadow-sm transition-shadow">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${urgencyDot[r.urgency] ?? 'bg-gray-300'}`} />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">{r.title}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <div className="flex-1 bg-gray-100 rounded-full h-1.5 max-w-30">
                          <div className="bg-teal-500 h-1.5 rounded-full" style={{ width: `${progress}%` }} />
                        </div>
                        <span className="text-xs text-gray-400">{r.quantityFulfilled}/{r.quantityNeeded} filled</span>
                      </div>
                    </div>
                    <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-medium shrink-0">
                      {r.status.replace(/_/g, ' ')}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Donor — AI-suggested crises */}
      {role === 'DONOR' && suggestedCrises.length > 0 && (
        <section className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Crises to support</h2>
            <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-medium">
              Based on your history
            </span>
          </div>
          <div className="space-y-3">
            {suggestedCrises.map((c) => (
              <div key={c.id} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-medium text-gray-900 truncate">{c.name}</p>
                    {c.alreadySupported && (
                      <span className="shrink-0 text-xs font-medium text-teal-700 bg-teal-50 border border-teal-200 px-1.5 py-0.5 rounded-full">
                        You've supported
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {c.location && <span className="text-xs text-gray-400">📍 {c.location}</span>}
                    <span className={`text-xs font-semibold px-1.5 py-0.5 rounded-full ${SEVERITY_COLOR[c.severity] ?? 'bg-gray-100 text-gray-500'}`}>
                      {c.severity}
                    </span>
                  </div>
                </div>
                <Link
                  href={`/donate?crisisId=${c.id}&crisisName=${encodeURIComponent(c.name)}&crisisType=${c.type}&severity=${c.severity}&location=${encodeURIComponent(c.location ?? '')}`}
                  className="shrink-0 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold px-3 py-1.5 rounded-lg transition-colors"
                >
                  Donate
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Donor — my donations with impact feed */}
      {role === 'DONOR' && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">My donations</h2>
            <Link href="/transparency" className="text-xs text-teal-600 hover:underline font-medium">
              View full transparency report →
            </Link>
          </div>
          {myDonations.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-400">
              <p className="text-3xl mb-2">💛</p>
              <p>No donations yet</p>
              <Link href="/donate" className="mt-3 inline-block text-amber-600 hover:underline text-sm">
                Make your first donation →
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {myDonations.map((d) => (
                <div key={d.id} className="bg-white rounded-xl border border-gray-200 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-gray-900">
                        {d.type === 'MONETARY'
                          ? `${d.amount} ${d.currency}`
                          : `${d.quantity} ${d.unit ?? ''} of ${d.itemName}`}
                      </p>
                      {d.note && <p className="text-xs text-gray-500 mt-0.5">{d.note}</p>}
                    </div>
                    {statusBadge(d.status)}
                  </div>

                  {/* Impact trail */}
                  <div className="mt-3 flex items-center gap-1 text-xs">
                    {(['PLEDGED','RECEIVED','ALLOCATED','DISTRIBUTED'] as const).map((s, i) => {
                      const statuses = ['PLEDGED','RECEIVED','ALLOCATED','DISTRIBUTED'];
                      const reached = statuses.indexOf(d.status) >= i;
                      return (
                        <div key={s} className="flex items-center gap-1">
                          <span className={`px-2 py-0.5 rounded-full font-medium ${reached ? 'bg-teal-100 text-teal-700' : 'bg-gray-100 text-gray-400'}`}>
                            {s.charAt(0) + s.slice(1).toLowerCase()}
                          </span>
                          {i < 3 && <span className={reached && statuses.indexOf(d.status) > i ? 'text-teal-400' : 'text-gray-200'}>→</span>}
                        </div>
                      );
                    })}
                  </div>

                  {/* Impact report */}
                  {d.impactSummary && (
                    <div className="mt-3 bg-green-50 border border-green-200 rounded-lg px-3 py-2 text-xs text-green-800">
                      <span className="font-semibold">Impact report: </span>{d.impactSummary}
                    </div>
                  )}
                  {!d.impactSummary && d.status !== 'CANCELLED' && (
                    <p className="mt-2 text-xs text-gray-400">
                      Impact report pending — you'll receive an email update 7 days after your pledge.
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
