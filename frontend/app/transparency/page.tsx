'use client';
import { useEffect, useState } from 'react';
import { transparency } from '@/lib/api';
import type { TransparencyStats } from '@/lib/types';
import Link from 'next/link';

const STATUS_FLOW = [
  { key: 'pledgedCount',     label: 'Pledged',     color: 'bg-amber-400',  text: 'text-amber-700',  desc: 'Donor logged a commitment — not yet confirmed by the organisation' },
  { key: 'receivedCount',    label: 'Received',    color: 'bg-blue-400',   text: 'text-blue-700',   desc: 'Organisation confirmed they received the donation' },
  { key: 'allocatedCount',   label: 'Allocated',   color: 'bg-purple-400', text: 'text-purple-700', desc: 'Assigned to a specific response team or operation' },
  { key: 'distributedCount', label: 'Distributed', color: 'bg-green-500',  text: 'text-green-700',  desc: 'Delivered to beneficiaries on the ground' },
] as const;

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 text-center">
      <p className="text-3xl font-bold text-gray-900">{value}</p>
      <p className="text-sm font-medium text-gray-600 mt-1">{label}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

export default function TransparencyPage() {
  const [stats, setStats] = useState<TransparencyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState(false);

  useEffect(() => {
    transparency.stats()
      .then(setStats)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  const fmt = (n: number) => new Intl.NumberFormat('en-US').format(n);
  const fmtMoney = (n: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Transparency Report</h1>
        <p className="text-gray-500 mt-1">Live data — updated in real time as activity flows through the platform.</p>
      </div>

      {/* How we work — honest model description */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6">
        <h2 className="font-bold text-gray-900 mb-2">How AllForAll works</h2>
        <p className="text-sm text-gray-700 leading-relaxed">
          AllForAll is a <strong>coordination platform</strong>, not a payment processor.
          We never handle money or goods. When a donor logs a donation here, it is a self-reported
          commitment — the actual transfer happens directly between the donor and the receiving
          organisation, completely off-platform. We track the status of those commitments so
          donors, organisations and the public can see what was pledged and what happened to it.
        </p>
        <div className="mt-3 grid sm:grid-cols-3 gap-3 text-center text-xs">
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="font-semibold text-gray-900">We do</p>
            <p className="text-gray-600 mt-1">Coordinate needs, providers and donors · Track commitment status · Verify organisations · Send impact receipts</p>
          </div>
          <div className="bg-red-50 rounded-lg p-3">
            <p className="font-semibold text-red-800">We don&apos;t</p>
            <p className="text-red-700 mt-1">Hold or transfer money · Process payments · Guarantee donation delivery · Take any cut of donations</p>
          </div>
          <div className="bg-amber-50 rounded-lg p-3">
            <p className="font-semibold text-amber-800">Dollar figures shown</p>
            <p className="text-amber-700 mt-1">Are <strong>self-reported pledges</strong> logged by donors. AllForAll cannot independently verify amounts.</p>
          </div>
        </div>
      </div>

      {loading && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[1,2,3,4].map(i => <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse" />)}
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-8 text-sm text-red-700">
          Could not load live stats — please refresh.
        </div>
      )}

      {stats && (
        <>
          {/* Key numbers */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
            <StatCard label="Active crises tracked" value={fmt(stats.activeCrisesCount)} />
            <StatCard label="Open help requests" value={fmt(stats.openHelpRequestsCount)} />
            <StatCard label="Professionals deployed" value={fmt(stats.deployedProvidersCount)} />
            <StatCard
              label="Aid committed"
              value={stats.totalDonationsAmount > 0 ? fmtMoney(stats.totalDonationsAmount) : fmt(stats.totalDonationsCount)}
              sub={stats.totalDonationsAmount > 0
                ? `${fmt(stats.totalDonationsCount)} pledges — self-reported`
                : 'pledges tracked'}
            />
          </div>

          {/* Fund flow pipeline */}
          <div className="bg-white rounded-xl border border-gray-200 p-6 mb-8">
            <h2 className="text-lg font-bold text-gray-900 mb-1">Donation commitment tracker</h2>
            <p className="text-sm text-gray-500 mb-5">
              Each donation commitment moves through these stages as donors and organisations update its status.
              Statuses are self-reported — AllForAll does not verify individual transactions.
            </p>
            <div className="space-y-3">
              {STATUS_FLOW.map(({ key, label, color, text, desc }) => {
                const count = stats[key] as number;
                const pct = stats.totalDonationsCount > 0
                  ? Math.round((count / stats.totalDonationsCount) * 100)
                  : 0;
                return (
                  <div key={key}>
                    <div className="flex items-center justify-between mb-1">
                      <div>
                        <span className={`text-sm font-semibold ${text}`}>{label}</span>
                        <span className="text-xs text-gray-400 ml-2">{desc}</span>
                      </div>
                      <span className="text-sm font-bold text-gray-700">{fmt(count)} <span className="font-normal text-gray-400">({pct}%)</span></span>
                    </div>
                    <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className={`h-full ${color} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top crises */}
          {stats.topCrises.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-6 mb-8">
              <h2 className="text-lg font-bold text-gray-900 mb-1">Top crises by aid committed</h2>
              <p className="text-xs text-gray-400 mb-4">Amounts are donor-declared pledges, not verified transfers.</p>
              <div className="space-y-3">
                {stats.topCrises.map((c) => (
                  <div key={c.crisisId} className="flex items-center justify-between gap-4">
                    <Link href={`/crises/${c.crisisId}`} className="text-sm font-medium text-gray-800 hover:text-teal-600 transition-colors flex-1 truncate">
                      {c.crisisName}
                    </Link>
                    <div className="text-right shrink-0">
                      {c.totalAmount > 0 && (
                        <p className="text-sm font-bold text-gray-900">
                          {fmtMoney(c.totalAmount)} <span className="text-xs font-normal text-gray-400">pledged</span>
                        </p>
                      )}
                      <p className="text-xs text-gray-400">{fmt(c.donationCount)} commitment{c.donationCount !== 1 ? 's' : ''}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Trust commitments */}
          <div id="commitments" className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Our commitments to you</h2>
            <ul className="space-y-3">
              {[
                { icon: '✓', text: '0% platform fee — we never handle or take a cut of donations' },
                { icon: '✓', text: 'Crises sourced from authoritative feeds (OCHA, GDACS, WHO) and cross-validated' },
                { icon: '✓', text: 'Receiving organisations are verified with registration numbers displayed' },
                { icon: '✓', text: '7-day impact receipt emailed to every donor so they can follow up directly' },
                { icon: '✓', text: 'Provider credentials verified in tiers: self-reported → platform-verified → partner-verified' },
                { icon: '✓', text: 'Donation status visible in real time — donors and orgs update it themselves' },
                { icon: '✓', text: 'All figures on this page are self-reported; we disclose that clearly rather than hiding it' },
              ].map(({ icon, text }) => (
                <li key={text} className="flex items-start gap-3 text-sm text-gray-700">
                  <span className="text-teal-600 font-bold shrink-0 mt-0.5">{icon}</span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
