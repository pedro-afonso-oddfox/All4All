'use client';
import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { user as userApi } from '@/lib/api';

export default function SettingsPage() {
  const { isAuthenticated, fullName, email, role, logout } = useAuth();
  const router = useRouter();
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) router.push('/login');
  }, [isAuthenticated, router]);

  if (!isAuthenticated) return null;

  async function handleExport() {
    setExporting(true);
    try {
      const data = await userApi.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'allforall-data-export.json';
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setDeleteError('');
    try {
      await userApi.deleteAccount();
      logout();
      router.push('/');
    } catch {
      setDeleteError('Something went wrong. Please try again or contact support.');
      setDeleting(false);
      setDeleteConfirm(false);
    }
  }

  const ROLE_LABEL: Record<string, string> = {
    PROVIDER: 'Skill Provider',
    REQUESTER: 'Help Requester',
    DONOR: 'Donor',
    COORDINATOR: 'Coordinator',
    ADMIN: 'Admin',
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-8">
        <Link href="/dashboard" className="text-sm text-gray-400 hover:text-gray-600 transition-colors">
          ← Back to Dashboard
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mt-3">Settings</h1>
        <p className="text-gray-500 mt-1">Manage your account and personal data</p>
      </div>

      {/* Account info */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 mb-5">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Your account</h2>
        <dl className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4 py-2 border-b border-gray-100">
            <dt className="text-gray-500">Name</dt>
            <dd className="font-medium text-gray-900">{fullName}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2 border-b border-gray-100">
            <dt className="text-gray-500">Email</dt>
            <dd className="font-medium text-gray-900">{email}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2">
            <dt className="text-gray-500">Account type</dt>
            <dd>
              <span className="bg-teal-50 text-teal-700 border border-teal-200 text-xs font-semibold px-2.5 py-1 rounded-full">
                {ROLE_LABEL[role ?? ''] ?? role}
              </span>
            </dd>
          </div>
        </dl>
        <p className="text-xs text-gray-400 mt-4 pt-4 border-t border-gray-100">
          To update your name or email address, please{' '}
          <a href="mailto:talktous@allforall.help" className="text-teal-600 hover:underline">
            contact support
          </a>
          .
        </p>
      </section>

      {/* Password */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 mb-5">
        <h2 className="text-base font-semibold text-gray-900 mb-1">Password</h2>
        <p className="text-sm text-gray-500 mb-4">
          Change your password using the secure reset flow — we'll send a link to your email.
        </p>
        <Link
          href="/forgot-password"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-600 hover:text-teal-800 transition-colors"
        >
          Reset password →
        </Link>
      </section>

      {/* Data export */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 mb-5">
        <h2 className="text-base font-semibold text-gray-900 mb-1">Your data</h2>
        <p className="text-sm text-gray-500 mb-4">
          Download a copy of all data AllForAll holds about you as a JSON file (GDPR Article 20 — data portability).
        </p>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 border border-gray-200 px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          {exporting ? 'Preparing download…' : 'Export my data'}
        </button>
      </section>

      {/* Danger zone */}
      <section className="bg-white rounded-xl border border-red-200 p-6">
        <h2 className="text-base font-semibold text-red-700 mb-1">Danger zone</h2>
        <p className="text-sm text-gray-500 mb-4">
          Permanently delete your account and all personal data. This action is irreversible.
        </p>

        {deleteError && (
          <p className="text-sm text-red-600 mb-3">{deleteError}</p>
        )}

        {!deleteConfirm ? (
          <button
            onClick={() => setDeleteConfirm(true)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-red-700 hover:text-red-900 bg-red-50 hover:bg-red-100 border border-red-200 px-4 py-2 rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Delete my account
          </button>
        ) : (
          <div className="bg-red-50 border border-red-300 rounded-xl p-4">
            <p className="text-sm font-semibold text-red-800 mb-1">Are you absolutely sure?</p>
            <p className="text-xs text-red-700 mb-3">
              This will permanently erase your profile, applications, donations, and all associated data.
              There is no way to recover your account after this.
            </p>
            <div className="flex gap-2">
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg disabled:opacity-50 transition-colors"
              >
                {deleting ? 'Deleting…' : 'Yes, delete everything'}
              </button>
              <button
                onClick={() => setDeleteConfirm(false)}
                className="text-xs text-gray-600 hover:underline px-2"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
