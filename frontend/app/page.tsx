import type { Metadata } from 'next';
import Image from 'next/image';
import ImpactCounter from '@/components/ImpactCounter';
import Logo from '@/components/Logo';
import Link from 'next/link';
import HeroCTA from '@/components/HeroCTA';
import HowItWorks from '@/components/HowItWorks';
import HelpRequestCard from '@/components/HelpRequestCard';
import { helpRequests } from '@/lib/api';
import { SITE_URL } from '@/lib/site';

const URGENCY_ORDER: Record<string, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

export const metadata: Metadata = {
  title: 'AllForAll — Connect People Who Can Help With People Who Need It',
  description:
    'The problem in a crisis isn\'t generosity — it\'s finding each other. AllForAll matches skilled people, resources and donations with verified crisis needs in real time.',
  // openGraph is a full object override at this segment (metadata merge is shallow,
  // not deep) — repeat url/type/siteName here or they silently disappear from the
  // root layout's openGraph for this page.
  openGraph: {
    title: 'AllForAll — Connect People Who Can Help With People Who Need It',
    description:
      'The problem in a crisis isn\'t generosity — it\'s finding each other. AllForAll matches skilled people, resources and donations with verified crisis needs in real time.',
    url: SITE_URL,
    type: 'website',
    siteName: 'AllForAll',
  },
};

export default async function HomePage() {
  let openRequests: Awaited<ReturnType<typeof helpRequests.list>> = [];
  try {
    openRequests = await helpRequests.list({ openOnly: true });
  } catch {
    // Marketing page must render even if the API is briefly unreachable.
  }
  const featuredRequests = [...openRequests]
    .sort((a, b) => (URGENCY_ORDER[a.urgency] ?? 9) - (URGENCY_ORDER[b.urgency] ?? 9))
    .slice(0, 3);

  return (
    <div>
      {/* Hero */}
      <div className="relative overflow-hidden text-white">
        {/* Background photo — a crisis being lived, not just illustrated */}
        <Image
          src="https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=1920&q=80"
          alt="A flooded street with submerged cars"
          fill
          priority
          className="object-cover object-center"
        />
        {/* Brand tint */}
        <div className="absolute inset-0 bg-linear-to-br from-orange-600/70 to-teal-700/70" />
        {/* Readability darkening — heavier at top & bottom for text/nav contrast */}
        <div className="absolute inset-0 bg-linear-to-b from-black/50 via-black/25 to-black/60" />

        <div className="relative max-w-3xl mx-auto px-4 py-16 text-center">
          <div className="flex justify-center mb-5">
            <Logo height={72} light variant="badge" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold max-w-2xl mx-auto mb-4 leading-tight drop-shadow-sm">
            Every crisis creates thousands of people willing to help.
          </h1>
          <p className="text-white/90 text-lg max-w-2xl mx-auto mb-8">
            The problem isn&apos;t generosity. It&apos;s finding each other. AllForAll matches
            skilled people, resources and donations with verified crisis needs in real time —
            connecting the right people to the right place, fast.
          </p>

          <HeroCTA />

          <p className="text-sm text-white/60">
            New here?{' '}
            <Link href="/about" className="text-white/90 hover:text-white underline underline-offset-2 transition-colors">
              Learn who we are
            </Link>
          </p>
        </div>
      </div>

      <ImpactCounter />
      <HowItWorks />

      {/* Real open needs — no invented examples, just what's actually posted */}
      {featuredRequests.length > 0 && (
        <div className="bg-white border-y border-gray-200">
          <div className="max-w-6xl mx-auto px-4 py-16">
            <div className="text-center mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Open needs right now</h2>
              <p className="text-gray-500">Verified requests currently open on AllForAll.</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {featuredRequests.map((req) => (
                <HelpRequestCard key={req.id} req={req} />
              ))}
            </div>
            <div className="text-center mt-8">
              <Link href="/help-requests" className="text-teal-600 hover:underline font-semibold text-sm">
                View all open requests →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Explore CTA */}
      <div className="bg-gray-50 border-t border-gray-200">
        <div className="max-w-3xl mx-auto px-4 py-14 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">See it happening right now</h2>
          <p className="text-gray-500 mb-6">
            Browse verified crises and live news events being tracked worldwide.
          </p>
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold px-6 py-2.5 rounded-full transition-colors"
          >
            🌍 Explore worldwide crises
          </Link>
        </div>
      </div>
    </div>
  );
}
