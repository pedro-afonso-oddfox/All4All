// Server-side guards for the AI routes, which spend API credit on every call.

const hits = new Map<string, { count: number; resetAt: number }>();

/**
 * Per-address limit. It lives in memory, so each server instance counts on its own: enough to
 * stop a simple loop, not a distributed attack.
 */
export function rateLimited(req: Request, bucket: string, max: number, windowMs = 60_000): boolean {
  const ip =
    req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown';
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);

  const key = `${bucket}|${ip}`;
  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count++;
  return entry.count > max;
}

/** Browsers always send Origin on POST, so this blocks other sites from using our AI routes. */
export function isCrossSite(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).host !== (req.headers.get('x-forwarded-host') ?? req.headers.get('host'));
  } catch {
    return true;
  }
}

/** Asks the API whether the caller's session is valid, using a cheap login-only endpoint. */
export async function isSignedIn(req: Request): Promise<boolean> {
  const authorization = req.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return false;
  try {
    const base = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080';
    const res = await fetch(`${base}/api/donations/mine`, {
      headers: { Authorization: authorization },
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
