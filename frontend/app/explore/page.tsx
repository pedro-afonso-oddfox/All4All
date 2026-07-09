import type { Metadata } from 'next';
import ImpactCounter from '@/components/ImpactCounter';
import HomeContent from '@/components/HomeContent';

export const metadata: Metadata = {
  title: 'Explore Worldwide Crises',
  description:
    'Browse verified crises and live news events worldwide, tracked in real time and matched with the people and resources who can help.',
};

export default function ExplorePage() {
  return (
    <div>
      <ImpactCounter />
      <HomeContent />
    </div>
  );
}
