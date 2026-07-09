import type { Metadata } from 'next';
import ImpactCounter from '@/components/ImpactCounter';
import Logo from '@/components/Logo';
import Link from 'next/link';
import HeroCTA from '@/components/HeroCTA';
import HowItWorks from '@/components/HowItWorks';

export const metadata: Metadata = {
  title: 'AllForAll — Connect People Who Can Help With People Who Need It',
  description:
    'The problem in a crisis isn\'t generosity — it\'s finding each other. AllForAll matches skilled people, resources and donations with verified crisis needs in real time.',
  openGraph: {
    title: 'AllForAll — Connect People Who Can Help With People Who Need It',
    description:
      'The problem in a crisis isn\'t generosity — it\'s finding each other. AllForAll matches skilled people, resources and donations with verified crisis needs in real time.',
  },
};

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <div className="bg-linear-to-r from-orange-500 to-teal-500 text-white">
        <div className="max-w-7xl mx-auto px-4 py-14 text-center">
          <div className="flex justify-center mb-6">
            <Logo height={160} light variant="badge" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold max-w-2xl mx-auto mb-4 leading-tight">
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
