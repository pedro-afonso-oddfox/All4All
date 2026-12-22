import type { AuthResponse, Crisis, HelpRequest, Provider, ProviderTrust, Donation, Application, Deployment, Review, CrisisContacts, NewsEvent, TransparencyStats } from './types';
import { ApiError } from './errors';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080';

/** Fired when the API rejects the stored session; AuthContext listens and signs out. */
export const SESSION_EXPIRED = 'auth:session-expired';

function token(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  };
  const jwt = token();
  if (jwt) headers['Authorization'] = `Bearer ${jwt}`;

  const res = await fetch(`${BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    // The API no longer accepts this session (expired, or the password changed): sign out.
    if (res.status === 401 && jwt) window.dispatchEvent(new Event(SESSION_EXPIRED));
    const body = await res.text();
    let detail = `HTTP ${res.status}`;
    try {
      const json = JSON.parse(body);
      detail = json.detail || json.message || json.error || detail;
    } catch { /* not JSON — use raw body if non-empty */ if (body) detail = body; }
    throw new ApiError(res.status, detail);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// ── Auth ──────────────────────────────────────────────────────────────────────
export const auth = {
  register: (body: object) => request<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: object) => request<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  verifyEmail: (token: string) => request<{ message: string }>(`/api/auth/verify-email?token=${encodeURIComponent(token)}`),
  resendVerification: (email: string) => request<{ message: string }>(`/api/auth/resend-verification?email=${encodeURIComponent(email)}`, { method: 'POST' }),
  forgotPassword: (email: string) => request<{ message: string }>('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (token: string, newPassword: string) => request<{ message: string }>('/api/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, newPassword }) }),
};

// ── User (GDPR) ───────────────────────────────────────────────────────────────
export const user = {
  deleteAccount: () => request<void>('/api/users/me', { method: 'DELETE' }),
  exportData: () => request<object>('/api/users/me/export'),
};

// ── Crises ───────────────────────────────────────────────────────────────────
export const crises = {
  list: (activeOnly = false) => request<Crisis[]>(`/api/crises?activeOnly=${activeOnly}`),
  get: (id: number) => request<Crisis>(`/api/crises/${id}`),
  create: (body: object) => request<Crisis>('/api/crises', { method: 'POST', body: JSON.stringify(body) }),
  contacts: (id: number) => request<CrisisContacts>(`/api/crises/${id}/contacts`),
  fromNewsEvent: (body: { headline: string; location: string | null; crisisType: string | null; severity: string | null; summary: string | null }) =>
    request<Crisis>('/api/crises/from-news-event', { method: 'POST', body: JSON.stringify(body) }),
  volunteer: (id: number, body: { message: string; skills: string[]; capacity: number; selectedOrgEmails: string[] }) =>
    request<void>(`/api/crises/${id}/volunteer`, { method: 'POST', body: JSON.stringify(body) }),
  volunteerDirect: (body: object) =>
    request<void>('/api/crises/volunteer/direct', { method: 'POST', body: JSON.stringify(body) }),
};

// ── Help Requests ────────────────────────────────────────────────────────────
export const helpRequests = {
  list: (params?: { crisisId?: number; category?: string; openOnly?: boolean }) => {
    const q = new URLSearchParams();
    if (params?.crisisId) q.set('crisisId', String(params.crisisId));
    if (params?.category) q.set('category', params.category);
    if (params?.openOnly) q.set('openOnly', 'true');
    return request<HelpRequest[]>(`/api/help-requests?${q}`);
  },
  get: (id: number) => request<HelpRequest>(`/api/help-requests/${id}`),
  create: (body: object) => request<HelpRequest>('/api/help-requests', { method: 'POST', body: JSON.stringify(body) }),
};

// ── Providers ────────────────────────────────────────────────────────────────
export const providers = {
  list: (availableOnly = false) => request<Provider[]>(`/api/providers?availableOnly=${availableOnly}`),
  get: (id: number) => request<Provider>(`/api/providers/${id}`),
  me: () => request<Provider>('/api/providers/me'),
  createProfile: (body: object) => request<Provider>('/api/providers', { method: 'POST', body: JSON.stringify(body) }),
  update: (id: number, body: object) => request<Provider>(`/api/providers/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  trust: (id: number) => request<ProviderTrust>(`/api/providers/${id}/trust`),
};

// ── Applications ─────────────────────────────────────────────────────────────
export const applications = {
  apply: (helpRequestId: number, body: object) =>
    request<Application>(`/api/applications/help-requests/${helpRequestId}`, { method: 'POST', body: JSON.stringify(body) }),
  mine: () => request<Application[]>('/api/applications/mine'),
  forRequest: (helpRequestId: number) =>
    request<Application[]>(`/api/applications/help-requests/${helpRequestId}`),
  updateStatus: (id: number, status: string) =>
    request<Application>(`/api/applications/${id}/status?status=${status}`, { method: 'PATCH' }),
};

// ── Donations ─────────────────────────────────────────────────────────────────
export const donations = {
  create: (body: object) => request<Donation>('/api/donations', { method: 'POST', body: JSON.stringify(body) }),
  mine: () => request<Donation[]>('/api/donations/mine'),
  byCrisis: (crisisId: number) => request<Donation[]>(`/api/donations?crisisId=${crisisId}`),
};

// ── Deployments ───────────────────────────────────────────────────────────────
export const deployments = {
  create: (helpRequestId: number, providerId: number) =>
    request<Deployment>(`/api/deployments?helpRequestId=${helpRequestId}&providerId=${providerId}`, { method: 'POST' }),
  byHelpRequest: (helpRequestId: number) =>
    request<Deployment[]>(`/api/deployments/help-requests/${helpRequestId}`),
  updateStatus: (id: number, status: string, notes?: string) =>
    request<Deployment>(`/api/deployments/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, notes }) }),
};

// ── Reviews ───────────────────────────────────────────────────────────────────
export const reviews = {
  create: (body: { deploymentId: number; rating: number; comment?: string }) =>
    request<Review>('/api/reviews', { method: 'POST', body: JSON.stringify(body) }),
  byProvider: (providerId: number) => request<Review[]>(`/api/reviews/providers/${providerId}`),
};

// ── News ──────────────────────────────────────────────────────────────────────
export const news = {
  events: () => request<NewsEvent[]>('/api/news/events'),
  streamUrl: () => `${BASE}/api/news/stream`,
};

// ── Transparency ──────────────────────────────────────────────────────────────
export const transparency = {
  stats: () => request<TransparencyStats>('/api/transparency/stats'),
};
