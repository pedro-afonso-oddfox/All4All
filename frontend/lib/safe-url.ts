/**
 * Returns `path` only if it stays on this site, otherwise `fallback`. Used for `returnTo`
 * parameters, which anyone can set by sharing a crafted link.
 */
export function safeReturnTo(path: string | null | undefined, fallback = ''): string {
  if (!path || !path.startsWith('/')) return fallback;
  try {
    const base = 'https://internal.invalid';
    const url = new URL(path, base); // also normalises "//host" and "/\host"
    return url.origin === base ? url.pathname + url.search + url.hash : fallback;
  } catch {
    return fallback;
  }
}
