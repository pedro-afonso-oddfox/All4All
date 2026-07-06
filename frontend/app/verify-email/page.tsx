'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { auth } from '@/lib/api';
import Link from 'next/link';
import { Suspense } from 'react';

function VerifyEmailContent() {
  const params = useSearchParams();
  const token = params.get('token');
  const [state, setState] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) { setState('error'); setMessage('No verification token found.'); return; }
    auth.verifyEmail(token)
      .then((r) => { setState('success'); setMessage(r.message); })
      .catch((e) => { setState('error'); setMessage(e?.message ?? 'Verification failed.'); });
  }, [token]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        {state === 'loading' && (
          <>
            <div className="text-5xl mb-4 animate-pulse">⏳</div>
            <p className="text-gray-500">Verifying your email…</p>
          </>
        )}
        {state === 'success' && (
          <>
            <div className="text-5xl mb-4">✅</div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Email verified!</h1>
            <p className="text-gray-500 mb-6">{message}</p>
            <Link href="/dashboard"
              className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-6 py-2.5 rounded-lg transition-colors">
              Go to dashboard
            </Link>
          </>
        )}
        {state === 'error' && (
          <>
            <div className="text-5xl mb-4">❌</div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Verification failed</h1>
            <p className="text-gray-500 mb-6">{message}</p>
            <Link href="/login" className="text-teal-600 hover:underline text-sm">Back to sign in</Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailContent />
    </Suspense>
  );
}
