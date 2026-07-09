'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Crisis, NewsEvent } from '@/lib/types';

type SelItem =
  | { kind: 'tracked'; crisis: Crisis }
  | { kind: 'live';    event: NewsEvent };

interface Props {
  selected: SelItem | null;
  onClose: () => void;
}

const SEVERITY_COLOR: Record<string, string> = {
  CRITICAL: 'bg-red-100 text-red-700 border-red-300',
  HIGH:     'bg-orange-100 text-orange-700 border-orange-300',
  MODERATE: 'bg-yellow-100 text-yellow-700 border-yellow-300',
  LOW:      'bg-green-100 text-green-700 border-green-300',
};

const TYPE_EMOJI: Record<string, string> = {
  NATURAL_DISASTER: '🌊', WAR: '⚔️', DISEASE_OUTBREAK: '🦠',
  FAMINE: '🌾', POLITICAL_INSTABILITY: '🏛️', OTHER: '🚨',
};

function Tag({ label }: { label: string }) {
  return (
    <span className="inline-block bg-gray-100 text-gray-700 text-xs font-medium px-2 py-0.5 rounded-full border border-gray-200">
      {label}
    </span>
  );
}

export default function CrisisModal({ selected, onClose }: Props) {
  const router = useRouter();

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  if (!selected) return null;

  // Keyframes injected once — no CSS module / Tailwind plugin required
  const styleTag = `
    @keyframes modal-emerge {
      from { opacity: 0; transform: scale(0.78) translateX(90px); }
      to   { opacity: 1; transform: scale(1)    translateX(0); }
    }
    @keyframes backdrop-in {
      from { opacity: 0; }
      to   { opacity: 1; }
    }
    .modal-backdrop { animation: backdrop-in 0.25s ease forwards; }
    .modal-card     { animation: modal-emerge 0.4s cubic-bezier(0.34, 1.15, 0.64, 1) forwards; }
  `;

  const isCrisis = selected.kind === 'tracked';
  const name     = isCrisis ? selected.crisis.name    : selected.event.headline;
  const severity = isCrisis ? selected.crisis.severity : (selected.event.severity ?? 'LOW');
  const type     = isCrisis ? selected.crisis.type     : (selected.event.crisisType ?? 'OTHER');
  const location = isCrisis ? selected.crisis.location : selected.event.location;
  const crisisId = isCrisis ? selected.crisis.id : (selected.event.relatedCrisisId ?? null);

  function openOfferHelp() {
    sessionStorage.setItem('offer-help-data', JSON.stringify({
      crisisId,
      crisisName: name,
      crisisType: type ?? null,
      severity:   severity ?? null,
      location:   location ?? null,
    }));
    onClose();
    router.push('/offer-help');
  }

  function openDonate() {
    if (!selected) return;
    sessionStorage.setItem('donate-data', JSON.stringify({
      crisisId:   isCrisis ? selected.crisis.id : (selected.event.relatedCrisisId ?? null),
      crisisName: name,
      crisisType: type ?? null,
      severity:   severity ?? null,
      location:   location ?? null,
    }));
    onClose();
    router.push('/donate');
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <style>{styleTag}</style>

      {/* Backdrop */}
      <div className="modal-backdrop absolute inset-0 bg-black/50 backdrop-blur-sm" />

      {/* Card — springs in from the sidebar side */}
      <div
        className="modal-card relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 p-6 pb-4 border-b border-gray-100">
          <div className="flex items-start gap-3 min-w-0">
            <span className="text-2xl mt-0.5 shrink-0">{TYPE_EMOJI[type] ?? '🚨'}</span>
            <div className="min-w-0">
              <h2 className="text-xl font-bold text-gray-900 leading-snug">{name}</h2>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${SEVERITY_COLOR[severity] ?? ''}`}>
                  {severity}
                </span>
                <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                  {type.replace(/_/g, ' ')}
                </span>
                {!isCrisis && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-green-50 text-green-600 border border-green-200">
                    Live
                  </span>
                )}
                {isCrisis && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-teal-50 text-teal-600 border border-teal-200">
                    Tracked
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 min-w-11 min-h-11 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">

          {/* Location + date */}
          <div className="flex flex-wrap gap-4 text-sm text-gray-500">
            {location && (
              <span className="flex items-center gap-1.5">
                <span>📍</span> {location}
              </span>
            )}
            {isCrisis && selected.crisis.startedOn && (
              <span className="flex items-center gap-1.5">
                <span>📅</span> Since {new Date(selected.crisis.startedOn).toLocaleDateString()}
              </span>
            )}
            {!isCrisis && selected.event.publishedAt && (
              <span className="flex items-center gap-1.5">
                <span>🕐</span> {new Date(selected.event.publishedAt).toLocaleString()}
              </span>
            )}
          </div>

          {/* Description / summary */}
          {isCrisis && selected.crisis.description && (
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Overview</h3>
              <p className="text-sm text-gray-700 leading-relaxed">{selected.crisis.description}</p>
            </div>
          )}
          {!isCrisis && selected.event.summary && (
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Summary</h3>
              <p className="text-sm text-gray-700 leading-relaxed">{selected.event.summary}</p>
            </div>
          )}

          {/* Live event specifics */}
          {!isCrisis && (
            <>
              {selected.event.estimatedAffected > 0 && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span className="text-lg">👥</span>
                  <span><strong>{selected.event.estimatedAffected.toLocaleString()}</strong> people estimated affected</span>
                </div>
              )}
              {selected.event.resourcesNeeded?.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Resources needed</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.event.resourcesNeeded.map((r) => <Tag key={r} label={r} />)}
                  </div>
                </div>
              )}
              {selected.event.professionsNeeded?.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Professions needed</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.event.professionsNeeded.map((p) => <Tag key={p} label={p} />)}
                  </div>
                </div>
              )}
              {selected.event.skillsNeeded?.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Skills needed</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.event.skillsNeeded.map((s) => <Tag key={s} label={s} />)}
                  </div>
                </div>
              )}
            </>
          )}

        </div>

        {/* Footer actions */}
        <div className="p-6 pt-0 flex flex-col sm:flex-row sm:flex-wrap gap-3">
          {isCrisis && (
            <Link
              href={`/crises/${selected.crisis.id}`}
              onClick={onClose}
              className="w-full sm:flex-1 text-center text-sm font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 py-2.5 rounded-xl transition-colors"
            >
              View Details
            </Link>
          )}
          {!isCrisis && selected.event.sourceUrl && (
            <a
              href={selected.event.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:flex-1 text-center text-sm font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 py-2.5 rounded-xl transition-colors"
            >
              Source ↗
            </a>
          )}
          <button
            onClick={openOfferHelp}
            className="w-full sm:flex-1 text-center text-sm font-semibold bg-orange-500 hover:bg-orange-600 text-white py-2.5 rounded-xl transition-colors"
          >
            🙋 Offer Help
          </button>
          <button
            onClick={openDonate}
            className="w-full sm:flex-1 text-center text-sm font-semibold bg-amber-400 hover:bg-amber-300 text-slate-900 py-2.5 rounded-xl transition-colors"
          >
            💛 Donate
          </button>
        </div>
      </div>
    </div>
  );
}
