'use client';
import { useEffect, useState } from 'react';
import { providers } from '@/lib/api';
import type { ProviderTrust, VerificationTier } from '@/lib/types';

const TIER_STYLES: Record<string, { pill: string; icon: string; label: string }> = {
  TRUSTED:    { pill: 'bg-green-100 text-green-800 border-green-200',  icon: '✓', label: 'Trusted'    },
  PROMISING:  { pill: 'bg-blue-100 text-blue-800 border-blue-200',    icon: '↑', label: 'Promising'  },
  UNVERIFIED: { pill: 'bg-gray-100 text-gray-600 border-gray-200',    icon: '?', label: 'Unverified' },
  CAUTION:    { pill: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: '!', label: 'Caution'  },
};

const VERIFICATION_STYLES: Record<VerificationTier, { pill: string; label: string; icon: string }> = {
  SELF_REPORTED:    { pill: 'bg-gray-100 text-gray-500 border-gray-200',   icon: '○', label: 'Self-reported'    },
  PLATFORM_VERIFIED:{ pill: 'bg-teal-100 text-teal-700 border-teal-200',   icon: '✓', label: 'Platform verified' },
  PARTNER_VERIFIED: { pill: 'bg-purple-100 text-purple-700 border-purple-200', icon: '★', label: 'Partner verified' },
};

interface Props {
  providerId: number;
  /** compact = just the pill; full = pill + detail panel */
  variant?: 'compact' | 'full';
  verificationTier?: VerificationTier;
}

export default function TrustBadge({ providerId, variant = 'compact', verificationTier }: Props) {
  const [trust, setTrust] = useState<ProviderTrust | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    providers.trust(providerId)
      .then(setTrust)
      .catch(() => setTrust(null))
      .finally(() => setLoading(false));
  }, [providerId]);

  if (loading) {
    return <span className="inline-block w-20 h-5 bg-gray-100 rounded-full animate-pulse" />;
  }
  if (!trust) return null;

  const style = TIER_STYLES[trust.tier] ?? TIER_STYLES.UNVERIFIED;

  if (variant === 'full') {
    const verStyle = verificationTier ? VERIFICATION_STYLES[verificationTier] : null;
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${style.pill}`}>
              {style.icon} {style.label}
            </span>
            <span className="text-lg font-bold text-gray-900">{trust.trustScore}<span className="text-sm font-normal text-gray-400">/100</span></span>
            {verStyle && (
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${verStyle.pill}`}>
                {verStyle.icon} {verStyle.label}
              </span>
            )}
          </div>
          {trust.aiPowered && (
            <span className="text-xs text-purple-600 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded-full font-medium">
              AI assessed
            </span>
          )}
        </div>

        <p className="text-sm text-gray-700 leading-relaxed mb-3">{trust.summary}</p>

        {trust.positiveSignals.length > 0 && (
          <ul className="space-y-1 mb-2">
            {trust.positiveSignals.map((s) => (
              <li key={s} className="flex items-start gap-1.5 text-xs text-green-700">
                <span className="mt-0.5 shrink-0">✓</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        )}

        {trust.concerns.length > 0 && (
          <ul className="space-y-1">
            {trust.concerns.map((c) => (
              <li key={c} className="flex items-start gap-1.5 text-xs text-amber-700">
                <span className="mt-0.5 shrink-0">!</span>
                <span>{c}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  // compact — pill with popover on click
  return (
    <div className="relative inline-block">
      <button
        onClick={() => setOpen((o) => !o)}
        className={`text-xs font-bold px-2.5 py-1 rounded-full border transition-opacity hover:opacity-80 ${style.pill}`}
      >
        {style.icon} {style.label} · {trust.trustScore}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="fixed z-20 inset-x-4 top-1/2 -translate-y-1/2 sm:absolute sm:inset-x-auto sm:top-full sm:left-0 sm:translate-y-0 sm:mt-1.5 sm:w-72 mx-auto sm:mx-0 max-w-96 bg-white rounded-xl border border-gray-200 shadow-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${style.pill}`}>
                {style.icon} {style.label} · {trust.trustScore}/100
              </span>
              {trust.aiPowered && (
                <span className="text-xs text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full font-medium border border-purple-100">
                  AI assessed
                </span>
              )}
            </div>
            <p className="text-xs text-gray-700 leading-relaxed mb-2">{trust.summary}</p>
            {trust.positiveSignals.length > 0 && (
              <ul className="space-y-0.5 mb-1">
                {trust.positiveSignals.map((s) => (
                  <li key={s} className="text-xs text-green-700 flex gap-1.5"><span>✓</span>{s}</li>
                ))}
              </ul>
            )}
            {trust.concerns.length > 0 && (
              <ul className="space-y-0.5 mt-1">
                {trust.concerns.map((c) => (
                  <li key={c} className="text-xs text-amber-700 flex gap-1.5"><span>!</span>{c}</li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
