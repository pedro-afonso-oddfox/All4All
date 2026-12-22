'use client';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { auth, providers as providersApi } from '@/lib/api';
import { friendlyMessage } from '@/lib/errors';
import { safeReturnTo } from '@/lib/safe-url';
import { useAuth } from '@/contexts/AuthContext';
import type { Role } from '@/lib/types';
import SkillPicker from '@/components/SkillPicker';

// ── Constants ─────────────────────────────────────────────────────────────────

const ROLES: { value: Role; label: string; desc: string; emoji: string }[] = [
  { value: 'PROVIDER',  label: 'Offer Skills', desc: 'Bring your expertise, equipment, or team', emoji: '🙋' },
  { value: 'REQUESTER', label: 'Request Help',  desc: 'Post needs on behalf of affected communities', emoji: '📋' },
  { value: 'DONOR',     label: 'Donate',        desc: 'Give money or goods to crisis relief', emoji: '💛' },
];

type OfferType = 'INDIVIDUAL' | 'TEAM';

// ── Helpers ───────────────────────────────────────────────────────────────────

function passwordStrength(pw: string): { score: number; label: string; color: string } {
  let score = 0;
  if (pw.length >= 8)  score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { score, label: 'Weak',   color: 'bg-red-500' };
  if (score <= 3) return { score, label: 'Fair',   color: 'bg-amber-500' };
  if (score <= 4) return { score, label: 'Good',   color: 'bg-teal-500' };
  return                 { score, label: 'Strong', color: 'bg-green-500' };
}

// ── AvailabilityFields ────────────────────────────────────────────────────────

function AvailabilityFields({
  fullAvail, onToggleFull,
  from, onFrom,
  to, onTo,
  hours, onHours,
}: {
  fullAvail: boolean; onToggleFull: () => void;
  from: string; onFrom: (v: string) => void;
  to: string; onTo: (v: string) => void;
  hours: string; onHours: (v: string) => void;
}) {
  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 cursor-pointer select-none">
        <input type="checkbox" checked={fullAvail} onChange={onToggleFull}
          className="w-4 h-4 accent-teal-600" />
        <span className="text-sm text-gray-700 font-medium">Full / open-ended availability</span>
      </label>
      {!fullAvail && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Available from *</label>
            <input type="date" required value={from} onChange={(e) => onFrom(e.target.value)}
              min={new Date().toISOString().slice(0, 10)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Until <span className="text-gray-400">(optional)</span></label>
            <input type="date" value={to} onChange={(e) => onTo(e.target.value)}
              min={from || new Date().toISOString().slice(0, 10)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
          </div>
        </div>
      )}
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Hours available per day</label>
        <div className="flex items-center gap-2">
          <input type="number" min={1} max={24} value={hours} onChange={(e) => onHours(e.target.value)}
            placeholder="e.g. 8"
            className="w-28 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
          <span className="text-sm text-gray-400">hrs/day</span>
        </div>
      </div>
    </div>
  );
}

// ── RegisterForm ──────────────────────────────────────────────────────────────

function RegisterForm() {
  const router = useRouter();
  const { login } = useAuth();
  const searchParams = useSearchParams();
  const returnTo  = safeReturnTo(searchParams.get('returnTo'));
  const roleParam = searchParams.get('role') as Role | null;

  const initialRole: Role =
    roleParam && ['PROVIDER', 'REQUESTER', 'DONOR'].includes(roleParam) ? roleParam : 'PROVIDER';

  // Step tracking: 1 = account basics, 2 = provider profile
  const [step, setStep] = useState(1);

  // ── Step 1 state ──
  const [s1, setS1] = useState({
    email: '', password: '', fullName: '', role: initialRole,
    organization: '', context: '', consentGiven: false,
  });
  const [s1Error, setS1Error] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; email?: string; password?: string }>({});

  function validateField(field: 'name' | 'email' | 'password', value: string) {
    if (field === 'name' && !value.trim()) {
      setFieldErrors((e) => ({ ...e, name: 'Full name is required.' }));
    } else if (field === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setFieldErrors((e) => ({ ...e, email: 'Enter a valid email address.' }));
    } else if (field === 'password' && value && value.length < 8) {
      setFieldErrors((e) => ({ ...e, password: 'Password must be at least 8 characters.' }));
    } else {
      setFieldErrors((e) => ({ ...e, [field]: undefined }));
    }
  }

  // ── Step 2 state (provider profile) ──
  const [offerType, setOfferType] = useState<OfferType>('INDIVIDUAL');
  // Individual
  const [indAge, setIndAge]   = useState('');
  // Shared
  const [location, setLocation] = useState('');
  const [skills, setSkills]     = useState<string[]>([]);
  const [fullAvail, setFullAvail] = useState(true);
  const [availFrom, setAvailFrom] = useState('');
  const [availTo, setAvailTo]     = useState('');
  const [hoursPerDay, setHoursPerDay] = useState('');
  const [bio, setBio] = useState('');
  // Team
  const [teamName, setTeamName]         = useState('');
  const [teamSize, setTeamSize]         = useState('');
  const [teamAvgAge, setTeamAvgAge]     = useState('');

  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const strength = passwordStrength(s1.password);
  const set1 = (f: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setS1((prev) => ({ ...prev, [f]: e.target.value }));

  // ── Step 1 → Step 2 ──
  function goToStep2(e: React.FormEvent) {
    e.preventDefault();
    if (!s1.consentGiven) { setS1Error('You must accept the Terms of Use and Privacy Policy.'); return; }
    if (s1.password.length < 8) { setS1Error('Password must be at least 8 characters.'); return; }
    setS1Error('');
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ── Final submit ──
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fullAvail && !availFrom) { setSubmitError('Please set your start date or enable full availability.'); return; }
    setLoading(true);
    setSubmitError('');
    try {
      // 1. Create the account
      const { context, ...rest } = s1;
      const authData = await auth.register({ ...rest, ...(context ? { context } : {}) });
      login(authData); // stores JWT in localStorage so next call is authenticated

      // 2. Build provider profile payload
      const profilePayload: Record<string, unknown> = {
        displayName: offerType === 'TEAM' ? teamName : s1.fullName,
        skills,
        location: location || null,
        available: true,
        bio: bio || null,
        offerType,
        hoursPerDay: hoursPerDay ? parseInt(hoursPerDay) : null,
        availabilityStartDate: fullAvail ? null : (availFrom || null),
        availabilityEndDate: fullAvail ? null : (availTo || null),
      };
      if (offerType === 'INDIVIDUAL') {
        profilePayload.capacity = hoursPerDay ? parseInt(hoursPerDay) : null;
        profilePayload.age = indAge ? parseInt(indAge) : null;
      } else {
        profilePayload.capacity = teamSize ? parseInt(teamSize) : null;
        profilePayload.teamSize = teamSize ? parseInt(teamSize) : null;
        profilePayload.teamAverageAge = teamAvgAge ? parseInt(teamAvgAge) : null;
      }

      // 3. Create provider profile (token already in localStorage)
      await providersApi.createProfile(profilePayload).catch(() => {
        // Profile creation failure is non-fatal — they can set it up later
      });

      // 4. Redirect to email verification
      const next = returnTo
        ? `/verify-email-sent?returnTo=${encodeURIComponent(returnTo)}`
        : '/verify-email-sent';
      router.push(next);
    } catch (err: unknown) {
      setSubmitError(friendlyMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const loginHref = returnTo ? `/login?returnTo=${encodeURIComponent(returnTo)}` : '/login';

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Join AllForAll</h1>
          <p className="text-gray-500 mt-1">Connect with crisis response teams worldwide</p>
          {s1.role === 'PROVIDER' && (
            <div className="flex items-center justify-center gap-3 mt-4">
              {['Account details', 'Provider profile'].map((label, i) => {
                const isActive  = step === i + 1;
                const isDone    = step > i + 1;
                return (
                  <div key={label} className="flex items-center gap-1.5">
                    {i > 0 && <div className={`w-8 h-px ${step > 1 ? 'bg-teal-400' : 'bg-gray-200'}`} />}
                    <div className={`flex items-center gap-1.5 text-xs font-medium ${
                      isActive ? 'text-teal-700' : isDone ? 'text-teal-500' : 'text-gray-400'
                    }`}>
                      <span className={`w-5 h-5 rounded-full text-[10px] flex items-center justify-center border ${
                        isActive ? 'bg-teal-600 text-white border-teal-600' :
                        isDone   ? 'bg-teal-100 text-teal-700 border-teal-300' :
                                   'bg-gray-100 text-gray-400 border-gray-200'
                      }`}>
                        {isDone ? '✓' : i + 1}
                      </span>
                      {label}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── STEP 1 ── */}
        {step === 1 && (
          <form onSubmit={s1.role === 'PROVIDER' ? goToStep2 : handleSubmit}
            className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">

            {/* Role selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">I want to…</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {ROLES.map(({ value, label, desc, emoji }) => (
                  <button key={value} type="button"
                    onClick={() => setS1((f) => ({ ...f, role: value, context: '', organization: '' }))}
                    className={`p-3 rounded-lg border text-left transition-all text-sm ${
                      s1.role === value ? 'border-teal-500 bg-teal-50' : 'border-gray-200 hover:border-gray-300'
                    }`}>
                    <span className="text-lg">{emoji}</span>
                    <p className="font-semibold mt-1">{label}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Donor: anonymous bypass */}
            {s1.role === 'DONOR' && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <p className="text-sm font-semibold text-amber-900 mb-1">Prefer to stay anonymous?</p>
                <p className="text-xs text-amber-800 mb-3">
                  You can donate directly to a verified organisation without an account.
                  We never handle funds — your donation goes straight to the org.
                </p>
                <Link href="/donate"
                  className="inline-block bg-amber-400 hover:bg-amber-300 text-slate-900 font-semibold text-xs px-4 py-2 rounded-lg transition-colors">
                  Donate without signing up →
                </Link>
                <p className="text-xs text-amber-700 mt-3">Or continue below to create an account and track your impact.</p>
              </div>
            )}

            {/* Base fields */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full name *</label>
              <input required value={s1.fullName} onChange={set1('fullName')} placeholder="Your full name"
                onBlur={(e) => validateField('name', e.target.value)}
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 ${fieldErrors.name ? 'border-red-400' : 'border-gray-300'}`} />
              {fieldErrors.name && <p className="text-xs text-red-600 mt-1">{fieldErrors.name}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
              <input required type="email" value={s1.email} onChange={set1('email')} placeholder="you@example.com"
                onBlur={(e) => validateField('email', e.target.value)}
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 ${fieldErrors.email ? 'border-red-400' : 'border-gray-300'}`} />
              {fieldErrors.email && <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password *</label>
              <input required type="password" minLength={8} value={s1.password} onChange={set1('password')}
                placeholder="Min. 8 characters"
                onBlur={(e) => validateField('password', e.target.value)}
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 ${fieldErrors.password ? 'border-red-400' : 'border-gray-300'}`} />
              {s1.password.length > 0 && (
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${strength.color}`}
                      style={{ width: `${(strength.score / 5) * 100}%` }} />
                  </div>
                  <span className={`text-xs font-medium ${strength.score <= 1 ? 'text-red-600' : strength.score <= 3 ? 'text-amber-600' : 'text-teal-600'}`}>
                    {strength.label}
                  </span>
                </div>
              )}
              {fieldErrors.password && <p className="text-xs text-red-600 mt-1">{fieldErrors.password}</p>}
            </div>

            {/* Role-specific fields */}
            {s1.role === 'PROVIDER' && (
              <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 text-sm">
                <p className="font-semibold text-teal-800 mb-1">Skills profile on the next step</p>
                <p className="text-xs text-teal-700">
                  After creating your account you'll set up your skills, availability, and location
                  so coordinators can match you to active needs.
                </p>
              </div>
            )}

            {s1.role === 'REQUESTER' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Organisation or community you represent *
                  </label>
                  <input required value={s1.organization} onChange={set1('organization')}
                    placeholder="NGO, local authority, affected community…"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    What situation are you responding to? *
                  </label>
                  <textarea required rows={3} value={s1.context} onChange={set1('context')}
                    placeholder="Briefly describe the crisis, what's needed, and your role in the response…"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none" />
                  <p className="text-xs text-gray-400 mt-1">
                    This builds trust with providers and coordinators who will see your requests.
                  </p>
                </div>
              </>
            )}

            {s1.role === 'DONOR' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Organisation <span className="text-gray-400">(optional)</span>
                </label>
                <input value={s1.organization} onChange={set1('organization')}
                  placeholder="Company, foundation…"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
            )}

            <label className="flex items-start gap-3 cursor-pointer">
              <input type="checkbox" checked={s1.consentGiven}
                onChange={(e) => setS1((f) => ({ ...f, consentGiven: e.target.checked }))}
                className="mt-0.5 w-4 h-4 accent-teal-600 shrink-0" required />
              <span className="text-sm text-gray-700">
                I have read and agree to the{' '}
                <Link href="/terms" target="_blank" className="text-teal-600 hover:underline">Terms of Use</Link>
                {' '}and{' '}
                <Link href="/privacy" target="_blank" className="text-teal-600 hover:underline">Privacy Policy</Link>.
                I understand my data is processed to facilitate crisis response coordination.
              </span>
            </label>

            {s1Error && <p className="text-sm text-red-600">{s1Error}</p>}

            <button type="submit" disabled={loading || !s1.consentGiven}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition-colors">
              {s1.role === 'PROVIDER' ? 'Next: Provider profile →' : loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>
        )}

        {/* ── STEP 2 — Provider profile ── */}
        {step === 2 && (
          <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">

            {/* Individual / Team toggle */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Are you joining as…</label>
              <div className="grid grid-cols-2 gap-3">
                {(['INDIVIDUAL', 'TEAM'] as OfferType[]).map((type) => (
                  <button key={type} type="button" onClick={() => setOfferType(type)}
                    className={`p-4 rounded-xl border-2 text-left transition-all ${
                      offerType === type ? 'border-teal-500 bg-teal-50' : 'border-gray-200 hover:border-gray-300'
                    }`}>
                    <span className="text-2xl">{type === 'INDIVIDUAL' ? '🧑' : '👥'}</span>
                    <p className="font-semibold text-sm mt-1.5">
                      {type === 'INDIVIDUAL' ? 'Individual' : 'Team'}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {type === 'INDIVIDUAL'
                        ? 'Offering your personal skills and time'
                        : 'Leading or representing an organised group'}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Team name (team only) */}
            {offerType === 'TEAM' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Team name *</label>
                <input required value={teamName} onChange={(e) => setTeamName(e.target.value)}
                  placeholder="e.g. Alpha Rescue Unit, Red Cross Volunteer Group…"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
            )}

            {/* Age (individual) / Team size + avg age (team) */}
            {offerType === 'INDIVIDUAL' ? (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Your age <span className="text-gray-400">(optional)</span>
                </label>
                <input type="number" min={16} max={100} value={indAge}
                  onChange={(e) => setIndAge(e.target.value)} placeholder="e.g. 34"
                  className="w-32 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Number of people *</label>
                  <input required type="number" min={2} value={teamSize}
                    onChange={(e) => setTeamSize(e.target.value)} placeholder="e.g. 12"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Average age <span className="text-gray-400">(optional)</span>
                  </label>
                  <input type="number" min={16} max={100} value={teamAvgAge}
                    onChange={(e) => setTeamAvgAge(e.target.value)} placeholder="e.g. 38"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
              </div>
            )}

            {/* Location */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Location / deployment area <span className="text-gray-400">(optional)</span>
              </label>
              <input value={location} onChange={(e) => setLocation(e.target.value)}
                placeholder="City, region, or country where you can respond"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
            </div>

            {/* Skills */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {offerType === 'TEAM' ? 'Team skills' : 'Your skills'}{' '}
                <span className="text-gray-400">(optional — add as many as you like)</span>
              </label>
              <SkillPicker skills={skills} onChange={setSkills} />
            </div>

            {/* Availability */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Availability</label>
              <AvailabilityFields
                fullAvail={fullAvail} onToggleFull={() => setFullAvail((v) => !v)}
                from={availFrom} onFrom={setAvailFrom}
                to={availTo} onTo={setAvailTo}
                hours={hoursPerDay} onHours={setHoursPerDay}
              />
            </div>

            {/* Bio */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Brief description <span className="text-gray-400">(optional)</span>
              </label>
              <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)}
                placeholder={offerType === 'TEAM'
                  ? "Describe your team's background, capabilities, and what crises you're best equipped for…"
                  : "Describe your background, certifications, and what you're best equipped to help with…"}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none" />
            </div>

            {submitError && <p className="text-sm text-red-600">{submitError}</p>}

            <div className="flex gap-3">
              <button type="button" onClick={() => setStep(1)}
                className="flex-none px-5 py-2.5 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                ← Back
              </button>
              <button type="submit" disabled={loading}
                className="flex-1 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition-colors">
                {loading ? 'Creating account…' : 'Create account'}
              </button>
            </div>
          </form>
        )}

        <p className="text-center text-sm text-gray-500 mt-4">
          Already have an account?{' '}
          <Link href={loginHref} className="text-teal-600 hover:underline font-medium">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={
      <div className="min-h-[70vh] flex items-center justify-center">
        <p className="text-gray-400">Loading…</p>
      </div>
    }>
      <RegisterForm />
    </Suspense>
  );
}
