'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Crisis, NewsEvent } from '@/lib/types';

type Props =
  | { kind: 'tracked'; crisis: Crisis }
  | { kind: 'live';    event: NewsEvent };

const SEVERITY: Record<string, { badge: string; border: string }> = {
  CRITICAL: { badge: 'bg-red-100 text-red-700',    border: 'border-l-red-600' },
  HIGH:     { badge: 'bg-orange-100 text-orange-700', border: 'border-l-orange-500' },
  MODERATE: { badge: 'bg-yellow-100 text-yellow-700', border: 'border-l-yellow-500' },
  LOW:      { badge: 'bg-green-100 text-green-700',  border: 'border-l-green-500' },
};

const TYPE_EMOJI: Record<string, string> = {
  NATURAL_DISASTER: '🌊', WAR: '⚔️', DISEASE_OUTBREAK: '🦠',
  FAMINE: '🌾', POLITICAL_INSTABILITY: '🏛️', OTHER: '🚨',
};

export default function CrisisMapCard(props: Props) {
  const router = useRouter();
  const tracked = props.kind === 'tracked';
  const severity    = tracked ? props.crisis.severity     : (props.event.severity ?? 'LOW');
  const name        = tracked ? props.crisis.name         : props.event.headline;
  const location    = tracked ? props.crisis.location     : props.event.location;
  const description = tracked ? props.crisis.description  : props.event.summary;
  const type        = tracked ? props.crisis.type         : (props.event.crisisType ?? 'OTHER');
  const since       = tracked ? props.crisis.startedOn    : null;

  const offerHelpUrl = tracked
    ? `/help-requests?crisisId=${props.crisis.id}`
    : props.event.relatedCrisisId != null
      ? `/help-requests?crisisId=${props.event.relatedCrisisId}`
      : '/help-requests';

  function openDonate() {
    sessionStorage.setItem('donate-data', JSON.stringify({
      crisisId:   tracked ? props.crisis.id : (props.event.relatedCrisisId ?? null),
      crisisName: name,
      crisisType: type ?? null,
      severity:   severity ?? null,
      location:   location ?? null,
    }));
    router.push('/donate');
  }

  const colors = SEVERITY[severity] ?? SEVERITY.LOW;

  return (
    <div className={`bg-white rounded-xl border border-gray-200 border-l-4 ${colors.border} p-4 hover:shadow-md transition-shadow flex flex-col h-full`}>
      {/* Body — linked to detail page for tracked, plain for live */}
      {tracked ? (
        <Link href={`/crises/${props.crisis.id}`} className="flex-1 flex flex-col">
          <CardBody name={name} location={location} description={description} type={type} since={since} severity={severity} tracked colors={colors} />
        </Link>
      ) : (
        <div className="flex-1 flex flex-col">
          <CardBody name={name} location={location} description={description} type={type} since={since} severity={severity} tracked={false} colors={colors} />
        </div>
      )}

      {/* Action buttons pinned to bottom */}
      <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
        <Link href={offerHelpUrl}
          className="flex-1 text-center text-sm font-semibold bg-orange-500 hover:bg-orange-600 text-white py-1.5 px-2 rounded-lg transition-colors">
          🙋 Offer Help
        </Link>
        <button onClick={openDonate}
          className="flex-1 text-center text-sm font-semibold bg-amber-400 hover:bg-amber-300 text-slate-900 py-1.5 px-2 rounded-lg transition-colors">
          💛 Donate
        </button>
      </div>
    </div>
  );
}

function CardBody({ name, location, description, type, since, severity, tracked, colors }: {
  name: string; location: string | null | undefined; description: string | null | undefined;
  type: string; since: string | null | undefined; severity: string; tracked: boolean;
  colors: { badge: string; border: string };
}) {
  return (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xl shrink-0">{TYPE_EMOJI[type] ?? '🚨'}</span>
          <h3 className="font-semibold text-gray-900 leading-tight line-clamp-2">{name}</h3>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${tracked ? 'bg-teal-50 text-teal-700 border-teal-200' : 'bg-green-50 text-green-700 border-green-200'}`}>
            {tracked ? 'Tracked' : 'Live'}
          </span>
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${colors.badge}`}>
            {severity}
          </span>
        </div>
      </div>

      {location && <p className="text-xs text-gray-500 mb-2">📍 {location}</p>}

      <p className="text-sm text-gray-600 line-clamp-3 mb-3 flex-1">
        {description ?? '—'}
      </p>

      <div className="flex items-center justify-between text-xs text-gray-400">
        <span>{type.replace(/_/g, ' ')}</span>
        {since && <span>Since {since}</span>}
      </div>
    </>
  );
}
