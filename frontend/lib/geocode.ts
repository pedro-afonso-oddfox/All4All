// Client-side geocoding via OpenStreetMap Nominatim (no API key, free, 1 req/sec limit)

const mem = new Map<string, { lat: number; lng: number } | null>();
const SK = 'geocache-v1';

// Hydrate in-memory cache from sessionStorage on first client load
if (typeof window !== 'undefined') {
  try {
    const raw = sessionStorage.getItem(SK);
    if (raw) {
      (JSON.parse(raw) as [string, { lat: number; lng: number } | null][]).forEach(([k, v]) =>
        mem.set(k, v)
      );
    }
  } catch {}
}

function persist() {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(SK, JSON.stringify([...mem.entries()]));
  } catch {}
}

// Serial promise chain — enforces one request at a time with a 1.1s inter-request gap
let chain: Promise<unknown> = Promise.resolve();
const inFlight = new Map<string, Promise<{ lat: number; lng: number } | null>>();

export function geocodeLocation(location: string): Promise<{ lat: number; lng: number } | null> {
  const key = location.trim().toLowerCase();
  if (!key) return Promise.resolve(null);
  if (mem.has(key)) return Promise.resolve(mem.get(key) ?? null);
  if (inFlight.has(key)) return inFlight.get(key)!;

  let resolveP!: (v: { lat: number; lng: number } | null) => void;
  const p = new Promise<{ lat: number; lng: number } | null>((res) => {
    resolveP = res;
  });

  chain = chain.then(async () => {
    // Check again after queue slot is acquired (might have been fetched by an earlier task)
    if (mem.has(key)) {
      resolveP(mem.get(key) ?? null);
      inFlight.delete(key);
      return;
    }
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(location.trim())}&format=json&limit=1`,
        {
          headers: {
            'User-Agent': 'AllForAll-Crisis-Platform/1.0',
            'Accept-Language': 'en',
          },
        }
      );
      const data = (await res.json()) as Array<{ lat: string; lon: string }>;
      const result = data[0]
        ? { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) }
        : null;
      mem.set(key, result);
      persist();
      resolveP(result);
    } catch {
      mem.set(key, null);
      resolveP(null);
    }
    inFlight.delete(key);
    // 1.1s gap to stay within Nominatim's 1 req/sec rate limit
    await new Promise<void>((r) => setTimeout(r, 1100));
  });

  inFlight.set(key, p);
  return p;
}

/** Synchronous cache check — returns immediately from in-memory cache, or null if not yet geocoded */
export function getCachedCoords(location: string): { lat: number; lng: number } | null {
  return mem.get(location.trim().toLowerCase()) ?? null;
}
