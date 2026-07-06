export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly detail: string,
  ) {
    super(detail);
    this.name = 'ApiError';
  }
}

/**
 * Returns a short, plain-English message suitable for showing directly to users.
 * Uses the backend's detail text only for status codes where it is guaranteed
 * to be application-level (not a stack trace or Spring internals).
 */
export function friendlyMessage(err: unknown): string {
  if (err instanceof ApiError) {
    switch (err.status) {
      case 400: return 'Please check your input and try again.';
      case 401: return 'You need to sign in to continue.';
      case 403: return 'You don\'t have permission to do this.';
      case 404: return 'The item you\'re looking for couldn\'t be found.';
      // 409 Conflict messages from this backend are always application-level (e.g. "Already applied")
      case 409: return err.detail;
      case 413: return 'The file or payload is too large.';
      case 422: return 'Something doesn\'t look right — please review your input.';
      case 429: return 'Too many requests. Please wait a moment and try again.';
      default:
        if (err.status >= 500) return 'Something went wrong on our end. Please try again later.';
        // Other 4xx — the backend detail is usually safe to show
        return err.detail || 'An unexpected error occurred.';
    }
  }
  // Network / CORS / fetch failure
  if (err instanceof TypeError) return 'Unable to reach the server. Please check your connection.';
  if (err instanceof Error && err.message) return err.message;
  return 'An unexpected error occurred.';
}
