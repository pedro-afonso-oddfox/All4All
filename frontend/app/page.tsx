import type { Metadata } from 'next';
import ImpactCounter from '@/components/ImpactCounter';
import Logo from '@/components/Logo';
import Link from 'next/link';
import HeroCTA from '@/components/HeroCTA';
import HomeContent from '@/components/HomeContent';

export const metadata: Metadata = {
  title: 'AllForAll — Real-time Crisis Coordination',
  description:
    'Connect your skills, resources, or donations with communities responding to active crises worldwide. Real-time humanitarian coordination powered by AI.',
  openGraph: {
    title: 'AllForAll — Real-time Crisis Coordination',
    description:
      'Connect your skills, resources, or donations with communities responding to active crises worldwide.',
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
          <p className="text-white/90 text-lg max-w-2xl mx-auto mb-8">
            Real-time crisis coordination — connecting professionals, resources and donors
            with communities in need, powered by AI.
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
      <HomeContent />
    </div>
  );
}
