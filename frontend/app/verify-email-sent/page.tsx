'use client';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { auth } from '@/lib/api';
import { safeReturnTo } from '@/lib/safe-url';
import Link from 'next/link';

function VerifyEmailSentContent() {
  const { email } = useAuth();
  const searchParams = useSearchParams();
  const returnTo = safeReturnTo(searchParams.get('returnTo'));

  const [resent, setResent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleResend() {
    if (!email) return;
    setLoading(true);
    try {
      await auth.resendVerification(email);
      setResent(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        <div className="text-5xl mb-4">✉</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Check your email</h1>
        <p className="text-gray-500 mb-6">
          We sent a verification link to <strong>{email ?? 'your email'}</strong>.
          Click the link in that email to activate your account.
        </p>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800 mb-6">
          You can still browse the platform while unverified, but some actions require email verification.
        </div>

        {returnTo && (
          <Link
            href={returnTo}
            className="block w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold px-6 py-2.5 rounded-lg transition-colors mb-4 text-sm"
          >
            ← Continue where you left off
          </Link>
        )}

        {!resent ? (
          <button onClick={handleResend} disabled={loading}
            className="text-sm text-teal-600 hover:underline disabled:opacity-50">
            {loading ? 'Sending…' : "Didn't receive it? Resend verification email"}
          </button>
        ) : (
          <p className="text-sm text-green-600 font-medium">Verification email resent.</p>
        )}

        <div className="mt-6">
          <Link href="/dashboard" className="text-sm text-gray-500 hover:text-gray-700">
            Go to dashboard →
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailSentPage() {
  return (
    <Suspense fallback={<div className="min-h-[70vh] flex items-center justify-center"><p className="text-gray-400">Loading…</p></div>}>
      <VerifyEmailSentContent />
    </Suspense>
  );
}
