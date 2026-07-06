'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { providers } from '@/lib/api';
import { friendlyMessage } from '@/lib/errors';
import { useAuth } from '@/contexts/AuthContext';
import type { NeedCategory } from '@/lib/types';

const CATEGORIES: { value: NeedCategory; label: string }[] = [
  { value: 'MEDICAL', label: 'Medical' },
  { value: 'RESCUE', label: 'Rescue' },
  { value: 'CONSTRUCTION', label: 'Construction' },
  { value: 'FIREFIGHTING', label: 'Firefighting' },
  { value: 'LOGISTICS', label: 'Logistics' },
  { value: 'WATER_SANITATION', label: 'Water & Sanitation' },
  { value: 'FOOD', label: 'Food' },
  { value: 'SHELTER', label: 'Shelter' },
  { value: 'POWER_ENERGY', label: 'Power & Energy' },
  { value: 'COMMUNICATIONS', label: 'Communications' },
  { value: 'PSYCHOSOCIAL', label: 'Psychosocial' },
  { value: 'OTHER', label: 'Other' },
];

export default function ProfileSetupPage() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();

  const [form, setForm] = useState({
    displayName: '',
    bio: '',
    skills: '',
    location: '',
    capacity: 1,
    available: true,
    categories: [] as NeedCategory[],
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center text-gray-500">
        <p className="font-medium mb-4">Sign in to set up your profile</p>
        <Link href="/login" className="text-teal-600 hover:underline">Sign in →</Link>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const skills = form.skills.split(',').map((s) => s.trim()).filter(Boolean);
      await providers.createProfile({
        displayName: form.displayName,
        bio: form.bio || undefined,
        skills,
        categories: form.categories,
        capacity: form.capacity,
        available: form.available,
        location: form.location || undefined,
      });
      router.push('/dashboard');
    } catch (err: unknown) {
      setError(friendlyMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  function toggleCategory(cat: NeedCategory) {
    setForm((f) => ({
      ...f,
      categories: f.categories.includes(cat)
        ? f.categories.filter((c) => c !== cat)
        : [...f.categories, cat],
    }));
  }

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Set up your provider profile</h1>
        <p className="text-gray-500 mt-1">
          This is how coordinators see you when you apply. A complete profile builds trust.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Display name *</label>
          <input
            required
            value={form.displayName}
            onChange={set('displayName')}
            placeholder="Your name or your organisation's name"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
          <textarea
            rows={4}
            value={form.bio}
            onChange={set('bio')}
            placeholder="Describe your background, experience, and what drives you to help…"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Skills <span className="text-gray-400">(comma-separated)</span>
          </label>
          <input
            value={form.skills}
            onChange={set('skills')}
            placeholder="e.g. trauma_surgery, field_triage, logistics, search_and_rescue"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Areas you can help with</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {CATEGORIES.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                onClick={() => toggleCategory(value)}
                className={`text-xs px-2.5 py-2 rounded-lg border text-left font-medium transition-colors ${
                  form.categories.includes(value)
                    ? 'bg-teal-500 text-white border-teal-500'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-teal-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Availability (days)</label>
            <input
              type="number"
              min={1}
              value={form.capacity}
              onChange={(e) => setForm((f) => ({ ...f, capacity: Number(e.target.value) }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <p className="text-xs text-gray-400 mt-1">Positions you can fill at once</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
            <input
              value={form.location}
              onChange={set('location')}
              placeholder="City, Country"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        <label className="flex items-center gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={form.available}
            onChange={(e) => setForm((f) => ({ ...f, available: e.target.checked }))}
            className="w-4 h-4 accent-teal-500"
          />
          <span className="text-sm font-medium text-gray-700">
            I'm currently available to take on new assignments
          </span>
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition-colors"
        >
          {submitting ? 'Saving…' : 'Save profile'}
        </button>
      </form>

      <p className="text-center text-sm text-gray-400 mt-4">
        <Link href="/dashboard" className="hover:underline">Skip for now →</Link>
      </p>
    </div>
  );
}
