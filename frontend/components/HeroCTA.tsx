'use client';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';

export default function HeroCTA() {
  const { isAuthenticated, authLoaded } = useAuth();

  const offerHref = authLoaded && isAuthenticated ? '/offer-help' : '/register?role=PROVIDER';
  const requestHref = authLoaded && isAuthenticated ? '/help-requests' : '/register?role=REQUESTER';

  return (
    <div className="flex flex-wrap justify-center gap-3 mb-4">
      <Link
        href={offerHref}
        className="bg-white text-orange-600 hover:bg-orange-50 font-semibold px-6 py-2.5 rounded-full transition-colors shadow-sm"
      >
        Offer Skills
      </Link>
      <Link
        href={requestHref}
        className="bg-white/20 border-2 border-white/80 text-white hover:bg-white/30 font-semibold px-6 py-2.5 rounded-full transition-colors"
      >
        Help Requests
      </Link>
      <Link
        href="/donate"
        className="bg-amber-400 text-slate-900 hover:bg-amber-300 font-bold px-6 py-2.5 rounded-full transition-colors shadow-sm"
      >
        Donate now
      </Link>
    </div>
  );
}
