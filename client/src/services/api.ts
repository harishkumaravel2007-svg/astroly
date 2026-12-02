/// <reference types="vite/client" />
const TOKEN_KEY = 'vakya_astro_jwt';
export const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export async function openProtectedPdf(storagePath: string): Promise<string> {
  const fileName = storagePath.split('/').pop() || '';
  const res = await apiRequest<{ ticket: string }>('/reports/pdf-ticket', {
    method: 'POST',
    body: JSON.stringify({ fileName }),
  });
  const url = `${API_ORIGIN}${storagePath}?ticket=${encodeURIComponent(res.ticket)}`;
  window.open(url, '_blank');
  return url;
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_ORIGIN}/api${path}`, {
    ...options,
    credentials: API_ORIGIN ? 'include' : 'same-origin',
    headers,
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}
