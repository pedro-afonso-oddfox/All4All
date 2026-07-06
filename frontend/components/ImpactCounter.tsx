'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { transparency } from '@/lib/api';
import type { TransparencyStats } from '@/lib/types';

export default function ImpactCounter() {
  const [stats, setStats] = useState<TransparencyStats | null>(null);

  useEffect(() => {
    transparency.stats().then(setStats).catch(() => {});
  }, []);

  if (!stats) return null;

  const fmt = (n: number) => new Intl.NumberFormat('en-US').format(n);
  const fmtMoney = (n: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);

  return (
    <div className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 py-4">
        {/* 0% fee trust strip */}
        <div className="flex items-center justify-center gap-2 mb-3 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2">
          <span>💛</span>
          <span>
            <strong>0% platform fee</strong> — AllForAll never handles money.
            Donations flow directly between you and the receiving organisation.
          </span>
          <Link href="/transparency" className="underline hover:text-amber-900 font-semibold ml-1">How it works →</Link>
        </div>

        {/* Live stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="text-center">
            <p className="text-2xl font-bold text-teal-600">{fmt(stats.activeCrisesCount)}</p>
            <p className="text-xs text-gray-500 mt-0.5">Active crises tracked</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-orange-500">{fmt(stats.openHelpRequestsCount)}</p>
            <p className="text-xs text-gray-500 mt-0.5">Open help requests</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-purple-600">{fmt(stats.deployedProvidersCount)}</p>
            <p className="text-xs text-gray-500 mt-0.5">Professionals deployed</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-amber-600">
              {stats.totalDonationsAmount > 0
                ? fmtMoney(stats.totalDonationsAmount)
                : `${fmt(stats.totalDonationsCount)} pledges`}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">Aid committed <span className="text-gray-400">(self-reported)</span></p>
          </div>
        </div>
      </div>
    </div>
  );
}
