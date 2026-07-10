import type { Metadata } from 'next';
import Link from 'next/link';
import type { Provider } from '@/lib/types';
import TrustBadge from '@/components/TrustBadge';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080';

async function getProvider(id: string): Promise<Provider | null> {
  try {
    const res = await fetch(`${API_BASE}/api/providers/${id}`, { cache: 'no-store' });
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}

// Individual provider profiles are reachable by direct link but not indexed —
// they show a real person's name and availability without explicit opt-in for public search.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const provider = await getProvider(id);
  return {
    title: provider ? provider.displayName : 'Provider',
    robots: { index: false, follow: true },
  };
}

function StarRating({ rating, count }: { rating: number; count: number }) {
  const rounded = Math.round(rating);
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex">
        {[1, 2, 3, 4, 5].map((star) => (
          <span key={star} className={star <= rounded ? 'text-amber-400' : 'text-gray-200'}>★</span>
        ))}
      </div>
      <span className="text-sm text-gray-500">
        {rating.toFixed(1)} ({count} review{count !== 1 ? 's' : ''})
      </span>
    </div>
  );
}

export default async function ProviderProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const provider = await getProvider(id);

  if (!provider) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-gray-400">
        <p className="text-5xl mb-3">👤</p>
        <p className="font-medium">Provider not found</p>
        <Link href="/help-requests" className="mt-4 inline-block text-teal-600 hover:underline">← Browse needs</Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Link href="/help-requests" className="text-sm text-gray-500 hover:text-teal-600 mb-4 inline-block">← Browse needs</Link>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        {/* Header */}
        <div className="flex items-start gap-4 mb-6">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-orange-400 to-teal-500 flex items-center justify-center text-white text-2xl font-bold shrink-0 select-none">
            {provider.displayName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h1 className="text-2xl font-bold text-gray-900">{provider.displayName}</h1>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                provider.available ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
              }`}>
                {provider.available ? 'Available' : 'Unavailable'}
              </span>
            </div>
            {provider.location && (
              <p className="text-sm text-gray-500">📍 {provider.location}</p>
            )}
            {provider.ratingCount > 0 && (
              <div className="mt-2">
                <StarRating rating={provider.ratingAvg} count={provider.ratingCount} />
              </div>
            )}
          </div>
        </div>

        {/* Bio */}
        {provider.bio && (
          <div className="mb-6">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">About</h2>
            <p className="text-gray-700 leading-relaxed">{provider.bio}</p>
          </div>
        )}

        {/* Categories */}
        {provider.categories?.length > 0 && (
          <div className="mb-6">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Areas of expertise</h2>
            <div className="flex flex-wrap gap-1.5">
              {provider.categories.map((cat) => (
                <span key={cat} className="text-xs bg-teal-50 text-teal-700 border border-teal-200 px-2.5 py-1 rounded-full font-medium">
                  {cat.replace(/_/g, ' ')}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Skills */}
        {provider.skills?.length > 0 && (
          <div className="mb-6">
            <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Skills</h2>
            <div className="flex flex-wrap gap-1.5">
              {provider.skills.map((s) => (
                <span key={s} className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">
                  {s.replace(/_/g, ' ')}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Footer stats */}
        <div className="pt-4 border-t border-gray-100 flex items-center gap-6 text-sm text-gray-500">
          <span>Availability: <strong className="text-gray-900">{provider.capacity} day{provider.capacity !== 1 ? 's' : ''}</strong></span>
          {provider.ratingCount === 0 && (
            <span className="text-gray-400 text-xs">No reviews yet</span>
          )}
        </div>
      </div>

      {/* AI Trust Assessment */}
      <div className="mt-4">
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2 px-1">Trust Assessment</h2>
        <TrustBadge providerId={provider.id} variant="full" />
      </div>
    </div>
  );
}
