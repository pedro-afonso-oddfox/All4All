'use client';
import { Suspense, useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { helpRequests, crises as crisesApi, news as newsApi } from '@/lib/api';
import { friendlyMessage } from '@/lib/errors';
import { useAuth } from '@/contexts/AuthContext';
import type { Crisis, NewsEvent, NeedCategory, Urgency } from '@/lib/types';
import Link from 'next/link';

type AiDraft = {
  title: string;
  description: string;
  category: NeedCategory;
  urgency: Urgency;
  requiredSkills: string[];
  location?: string;
  quantityNeeded: number;
};

function AiDraftPanel({ onApply }: { onApply: (draft: AiDraft) => void }) {
  const [open, setOpen]         = useState(false);
  const [prompt, setPrompt]     = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const [applied, setApplied]   = useState(false);
  const { token } = useAuth();

  async function handleGenerate() {
    if (!prompt.trim()) return;
    setLoading(true);
    setError('');
    setApplied(false);
    try {
      const res = await fetch('/api/ai/draft-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ description: prompt }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as { error?: string }).error ?? 'AI draft failed');
      }
      const draft = (await res.json()) as AiDraft;
      onApply(draft);
      setApplied(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'AI draft failed');
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full mb-5 flex items-center gap-2 bg-linear-to-r from-teal-50 to-blue-50 border border-teal-200 rounded-xl px-4 py-3 text-sm font-semibold text-teal-700 hover:from-teal-100 hover:to-blue-100 transition-colors"
      >
        <span className="text-base">✨</span>
        Draft with AI — describe the need in plain language
      </button>
    );
  }

  return (
    <div className="mb-5 bg-linear-to-r from-teal-50 to-blue-50 border border-teal-200 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-semibold text-teal-700">✨ AI Request Drafter</p>
        <button type="button" onClick={() => { setOpen(false); setApplied(false); setError(''); }}
          className="text-gray-400 hover:text-gray-600 text-lg leading-none">×</button>
      </div>
      <textarea
        rows={3}
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="e.g. We urgently need 3 trauma surgeons in Kyiv to help with blast injury patients. High priority, need people with field triage and OR experience."
        className="w-full border border-teal-200 bg-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
      />
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
      {applied && <p className="text-xs text-teal-700 font-medium mt-1">Draft applied — review and adjust the fields below.</p>}
      <button
        type="button"
        onClick={handleGenerate}
        disabled={loading || !prompt.trim()}
        className="mt-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-1.5 rounded-lg transition-colors"
      >
        {loading ? 'Drafting…' : 'Generate draft'}
      </button>
    </div>
  );
}

const CATEGORIES: NeedCategory[] = ['MEDICAL','RESCUE','CONSTRUCTION','FIREFIGHTING','LOGISTICS','WATER_SANITATION','FOOD','SHELTER','POWER_ENERGY','COMMUNICATIONS','PSYCHOSOCIAL','OTHER'];
const URGENCIES: Urgency[] = ['LOW','MEDIUM','HIGH','CRITICAL'];

const SEVERITY_DOT: Record<string, string> = {
  CRITICAL: 'bg-red-500',
  HIGH:     'bg-orange-400',
  MODERATE: 'bg-yellow-400',
  LOW:      'bg-green-400',
};

// ── Unified item shown in the combobox dropdown ───────────────────────────────
type ComboItem =
  | { kind: 'crisis'; crisis: Crisis }
  | { kind: 'event'; event: NewsEvent };

function itemLabel(item: ComboItem): string {
  return item.kind === 'crisis' ? item.crisis.name : item.event.headline;
}
function itemSublabel(item: ComboItem): string {
  if (item.kind === 'crisis') {
    return `${item.crisis.location ?? '—'} · ${item.crisis.type.replace(/_/g, ' ')} · ${item.crisis.status}`;
  }
  return `${item.event.location ?? '—'} · ${item.event.crisisType ?? 'UNKNOWN'} · Live Feed`;
}
function itemSeverity(item: ComboItem): string {
  const s = item.kind === 'crisis' ? item.crisis.severity : item.event.severity;
  return SEVERITY_DOT[s ?? ''] ?? 'bg-gray-400';
}

// ── Searchable combobox with grouped sections ──────────────────────────────────
function CrisisCombobox({
  trackedCrises,
  liveEvents,
  value,
  onSelectCrisis,
  promoting,
}: {
  trackedCrises: Crisis[];
  liveEvents: NewsEvent[];
  value: string;
  onSelectCrisis: (id: string, fromEvent?: NewsEvent) => Promise<void>;
  promoting: boolean;
}) {
  const [query, setQuery]     = useState('');
  const [open, setOpen]       = useState(false);
  const [focused, setFocused] = useState(-1);
  const containerRef          = useRef<HTMLDivElement>(null);
  const inputRef              = useRef<HTMLInputElement>(null);

  const selected = trackedCrises.find((c) => String(c.id) === value);

  // News events that are not already tracked as a crisis in our DB
  const untrackedEvents = liveEvents.filter(
    (e) => e.relatedCrisisId == null && !trackedCrises.some(
      (c) => c.name.toLowerCase() === e.headline.toLowerCase()
    )
  );

  const q = query.trim().toLowerCase();
  const filteredCrises = q
    ? trackedCrises.filter((c) =>
        c.name.toLowerCase().includes(q) || (c.location ?? '').toLowerCase().includes(q))
    : trackedCrises;

  const filteredEvents = q
    ? untrackedEvents.filter((e) =>
        e.headline.toLowerCase().includes(q) || (e.location ?? '').toLowerCase().includes(q))
    : untrackedEvents;

  // Flat list of all items for keyboard nav
  const allItems: ComboItem[] = [
    ...filteredCrises.map((c): ComboItem => ({ kind: 'crisis', crisis: c })),
    ...filteredEvents.map((e): ComboItem => ({ kind: 'event', event: e })),
  ];

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  async function select(item: ComboItem) {
    setQuery('');
    setOpen(false);
    setFocused(-1);
    if (item.kind === 'crisis') {
      await onSelectCrisis(String(item.crisis.id));
    } else {
      const e = item.event;
      if (e.relatedCrisisId != null) {
        await onSelectCrisis(String(e.relatedCrisisId));
      } else {
        // Promote the live event to a tracked crisis
        await onSelectCrisis('', e);
      }
    }
  }

  function clear() {
    onSelectCrisis('');
    setQuery('');
    inputRef.current?.focus();
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setFocused((f) => Math.min(f + 1, allItems.length - 1)); }
    if (e.key === 'ArrowUp')   { e.preventDefault(); setFocused((f) => Math.max(f - 1, 0)); }
    if (e.key === 'Enter' && focused >= 0 && allItems[focused]) { e.preventDefault(); select(allItems[focused]); }
    if (e.key === 'Escape') { setOpen(false); setQuery(''); }
  }

  return (
    <div ref={containerRef} className="relative">
      <div className={`flex items-center border rounded-lg px-3 py-2 gap-2 bg-white transition-shadow ${open ? 'ring-2 ring-teal-500 border-teal-400' : 'border-gray-300'}`}>
        {selected && !open ? (
          <>
            <span className={`shrink-0 w-2 h-2 rounded-full ${SEVERITY_DOT[selected.severity] ?? 'bg-gray-400'}`} />
            <span className="flex-1 text-sm text-gray-900 truncate">{selected.name}</span>
            <span className="text-xs text-gray-400 shrink-0">{selected.location ?? selected.type}</span>
            <button type="button" onClick={clear}
              className="text-gray-400 hover:text-gray-600 text-lg leading-none shrink-0 ml-1">×</button>
          </>
        ) : (
          <>
            <span className="text-gray-400 text-sm shrink-0">🔍</span>
            <input
              ref={inputRef}
              type="text"
              placeholder={selected ? selected.name : 'Search tracked crises or live news feed…'}
              value={query}
              onChange={(e) => { setQuery(e.target.value); setOpen(true); setFocused(-1); }}
              onFocus={() => setOpen(true)}
              onKeyDown={handleKey}
              className="flex-1 text-sm outline-none bg-transparent placeholder-gray-400"
            />
            {query && (
              <button type="button" onClick={() => { setQuery(''); setFocused(-1); }}
                className="text-gray-400 hover:text-gray-600 text-lg leading-none shrink-0">×</button>
            )}
          </>
        )}
      </div>

      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-72 overflow-y-auto">
          {promoting ? (
            <p className="text-sm text-gray-400 px-4 py-3 text-center">Adding to tracked crises…</p>
          ) : allItems.length === 0 ? (
            <p className="text-sm text-gray-400 px-4 py-3 text-center">No results for "{query}"</p>
          ) : (
            <>
              {filteredCrises.length > 0 && (
                <>
                  <p className="text-xs font-semibold text-gray-400 px-4 pt-3 pb-1 uppercase tracking-wide">
                    Tracked Crises
                  </p>
                  {filteredCrises.map((c) => {
                    const item: ComboItem = { kind: 'crisis', crisis: c };
                    const idx = allItems.indexOf(item);
                    return (
                      <button
                        key={`c-${c.id}`}
                        type="button"
                        onMouseDown={() => select(item)}
                        onMouseEnter={() => setFocused(idx)}
                        className={`w-full flex items-start gap-3 px-4 py-2.5 text-left hover:bg-teal-50 transition-colors ${focused === idx ? 'bg-teal-50' : ''}`}
                      >
                        <span className={`shrink-0 w-2 h-2 rounded-full mt-1.5 ${itemSeverity(item)}`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{c.name}</p>
                          <p className="text-xs text-gray-400 truncate">{itemSublabel(item)}</p>
                        </div>
                      </button>
                    );
                  })}
                </>
              )}

              {filteredEvents.length > 0 && (
                <>
                  <p className="text-xs font-semibold text-gray-400 px-4 pt-3 pb-1 uppercase tracking-wide border-t border-gray-100 mt-1">
                    From Live Feed
                  </p>
                  {filteredEvents.map((e) => {
                    const item: ComboItem = { kind: 'event', event: e };
                    const flatIdx = filteredCrises.length + filteredEvents.indexOf(e);
                    return (
                      <button
                        key={`e-${e.id}`}
                        type="button"
                        onMouseDown={() => select(item)}
                        onMouseEnter={() => setFocused(flatIdx)}
                        className={`w-full flex items-start gap-3 px-4 py-2.5 text-left hover:bg-teal-50 transition-colors ${focused === flatIdx ? 'bg-teal-50' : ''}`}
                      >
                        <span className={`shrink-0 w-2 h-2 rounded-full mt-1.5 ${itemSeverity(item)}`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{e.headline}</p>
                          <p className="text-xs text-gray-400 truncate">{itemSublabel(item)}</p>
                        </div>
                        <span className="shrink-0 text-xs bg-teal-100 text-teal-700 px-1.5 py-0.5 rounded font-medium">
                          Live
                        </span>
                      </button>
                    );
                  })}
                </>
              )}
            </>
          )}
        </div>
      )}

      {/* Hidden native input for form validation */}
      <input type="text" required readOnly tabIndex={-1} value={value}
        className="sr-only" aria-hidden="true" />
    </div>
  );
}

// ── Main form ──────────────────────────────────────────────────────────────────
function NewHelpRequestForm() {
  const sp = useSearchParams();
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  const [trackedCrises, setTrackedCrises] = useState<Crisis[]>([]);
  const [liveEvents, setLiveEvents]       = useState<NewsEvent[]>([]);
  const [promoting, setPromoting]         = useState(false);

  const [form, setForm] = useState({
    crisisId: sp.get('crisisId') ?? '',
    title: '',
    category: 'MEDICAL' as NeedCategory,
    urgency: 'HIGH' as Urgency,
    description: '',
    quantityNeeded: 1,
    location: '',
    requiredSkills: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([crisesApi.list(), newsApi.events()])
      .then(([c, e]) => { setTrackedCrises(c); setLiveEvents(e); })
      .catch(() => {});
  }, []);

  const handleSelectCrisis = useCallback(async (id: string, fromEvent?: NewsEvent) => {
    if (!fromEvent) {
      setForm((f) => ({ ...f, crisisId: id }));
      return;
    }
    setPromoting(true);
    try {
      const crisis = await crisesApi.fromNewsEvent({
        headline: fromEvent.headline,
        location: fromEvent.location,
        crisisType: fromEvent.crisisType,
        severity: fromEvent.severity,
        summary: fromEvent.summary,
      });
      // Add the newly tracked crisis to the list so it shows up as "Tracked"
      setTrackedCrises((prev) => prev.some((c) => c.id === crisis.id) ? prev : [...prev, crisis]);
      setForm((f) => ({ ...f, crisisId: String(crisis.id) }));
    } catch (err) {
      setError(friendlyMessage(err));
    } finally {
      setPromoting(false);
    }
  }, []);

  function applyAiDraft(draft: AiDraft) {
    setForm((f) => ({
      ...f,
      title: draft.title ?? f.title,
      category: (draft.category as NeedCategory) ?? f.category,
      urgency: (draft.urgency as Urgency) ?? f.urgency,
      description: draft.description ?? f.description,
      requiredSkills: (draft.requiredSkills ?? []).join(', '),
      location: draft.location ?? f.location,
      quantityNeeded: draft.quantityNeeded ?? f.quantityNeeded,
    }));
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center text-gray-500">
        <p className="text-4xl mb-3">🔒</p>
        <p className="font-medium mb-4">Sign in to post a help request</p>
        <Link href="/login" className="text-teal-600 hover:underline">Sign in →</Link>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.crisisId) { setError('Please select a crisis'); return; }
    setSubmitting(true);
    setError('');
    try {
      const skills = form.requiredSkills.split(',').map((s) => s.trim()).filter(Boolean);
      await helpRequests.create({
        crisisId: Number(form.crisisId),
        title: form.title,
        category: form.category,
        urgency: form.urgency,
        description: form.description,
        quantityNeeded: form.quantityNeeded,
        location: form.location,
        requiredSkills: skills,
      });
      router.push(form.crisisId ? `/crises/${form.crisisId}` : '/help-requests');
    } catch (e: unknown) {
      setError(friendlyMessage(e));
    } finally {
      setSubmitting(false);
    }
  }

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Post a Help Request</h1>
      <AiDraftPanel onApply={applyAiDraft} />
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Crisis *</label>
          <CrisisCombobox
            trackedCrises={trackedCrises}
            liveEvents={liveEvents}
            value={form.crisisId}
            onSelectCrisis={handleSelectCrisis}
            promoting={promoting}
          />
          {trackedCrises.length === 0 && liveEvents.length === 0 && (
            <p className="text-xs text-gray-400 mt-1">Loading crises and live feed…</p>
          )}
          {promoting && (
            <p className="text-xs text-teal-600 mt-1">Adding crisis from live feed…</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
          <input required value={form.title} onChange={set('title')} placeholder="e.g. Emergency Medical Teams Needed"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
            <select required value={form.category} onChange={set('category')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Urgency *</label>
            <select required value={form.urgency} onChange={set('urgency')}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500">
              {URGENCIES.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea rows={4} value={form.description} onChange={set('description')}
            placeholder="Describe what you need, who should apply, and any relevant context…"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Quantity needed</label>
            <input type="number" min={1} value={form.quantityNeeded}
              onChange={(e) => setForm((f) => ({ ...f, quantityNeeded: Number(e.target.value) }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
            <input value={form.location} onChange={set('location')} placeholder="City, Country"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Required skills <span className="text-gray-400">(comma-separated)</span></label>
          <input value={form.requiredSkills} onChange={set('requiredSkills')}
            placeholder="e.g. trauma_surgery, field_triage, emergency_medicine"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={submitting || promoting}
          className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition-colors">
          {submitting ? 'Submitting…' : 'Post Help Request'}
        </button>
      </form>
    </div>
  );
}

export default function NewHelpRequestPage() {
  return (
    <Suspense fallback={<div className="max-w-2xl mx-auto px-4 py-20 text-center text-gray-400">Loading…</div>}>
      <NewHelpRequestForm />
    </Suspense>
  );
}
