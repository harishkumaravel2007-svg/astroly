/// <reference types="vite/client" />
const TOKEN_KEY = 'vakya_astro_jwt';
export const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export async function fetchProtectedPdfBlob(storagePath: string): Promise<{ blob: Blob; fileName: string; url: string }> {
  const fileName = storagePath.split('/').pop() || 'vakya-jathagam.pdf';
  const res = await apiRequest<{ ticket: string }>('/reports/pdf-ticket', {
    method: 'POST',
    body: JSON.stringify({ fileName }),
  });
  const url = `${API_ORIGIN}${storagePath}?ticket=${encodeURIComponent(res.ticket)}`;
  const resp = await fetch(url, { credentials: API_ORIGIN ? 'include' : 'same-origin' });
  if (!resp.ok) {
    throw new Error('அறிக்கை PDF கோப்பைப் பதிவிறக்க முடியவில்லை.');
  }
  const blob = await resp.blob();
  return { blob, fileName, url };
}

export async function openProtectedPdf(storagePath: string): Promise<string> {
  try {
    const { blob, fileName, url } = await fetchProtectedPdfBlob(storagePath);
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    return url;
  } catch {
    const fileName = storagePath.split('/').pop() || 'vakya-jathagam.pdf';
    const res = await apiRequest<{ ticket: string }>('/reports/pdf-ticket', {
      method: 'POST',
      body: JSON.stringify({ fileName }),
    });
    const url = `${API_ORIGIN}${storagePath}?ticket=${encodeURIComponent(res.ticket)}`;
    window.open(url, '_blank');
    return url;
  }
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function localizeApiError(msg: string, status?: number): string {
  const lower = msg.toLowerCase();
  if (lower.includes('invalid credentials') || lower.includes('invalid email or password')) {
    return 'மின்னஞ்சல் அல்லது கடவுச்சொல் தவறானது.';
  }
  if (lower.includes('locked')) {
    return 'தவறான முயற்சிகள் அதிகமானதால் கணக்கு தற்காலிகமாகப் பூட்டப்பட்டுள்ளது.';
  }
  if (lower.includes('two-factor') || lower.includes('totp')) {
    return 'இரு-படி சரிபார்ப்பு குறியீடு தேவை அல்லது தவறானது.';
  }
  if (lower.includes('unauthorized') || status === 401) {
    return 'அங்கீகாரம் இல்லை. மீண்டும் உள்நுழையவும்.';
  }
  if (lower.includes('forbidden') || lower.includes('permission') || status === 403) {
    return 'இந்தச் செயலைச் செய்ய உங்களுக்கு அனுமதி இல்லை.';
  }
  if (lower.includes('not found') || status === 404) {
    return 'கோரப்பட்ட தகவல் கிடைக்கவில்லை.';
  }
  if (lower.includes('already exists') || status === 409) {
    return 'இந்தப் பதிவு ஏற்கனவே உள்ளது.';
  }
  if (lower.includes('too many requests') || status === 429) {
    return 'அதிகப்படியான கோரிக்கைகள். சற்று நேரம் கழித்து முயற்சிக்கவும்.';
  }
  if (/[\u0B80-\u0BFF]/.test(msg)) {
    return msg;
  }
  return status ? `கோரிக்கை தோல்வியடைந்தது (நிலை ${status}).` : 'செயல்பாட்டில் பிழை ஏற்பட்டது.';
}

export class ApiError extends Error {
  status: number;
  data: any;
  constructor(message: string, status: number, data: any) {
    super(localizeApiError(message, status));
    this.status = status;
    this.data = data;
  }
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
    const msg = typeof errBody.error === 'string' ? errBody.error : `Request failed (${res.status})`;
    throw new ApiError(msg, res.status, errBody);
  }
  return res.json() as Promise<T>;
}

export async function downloadWithAuth(path: string, fallbackFileName: string, options: RequestInit = {}): Promise<void> {
  const token = getToken();
  const headers: Record<string, string> = {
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
    throw new ApiError(typeof errBody.error === 'string' ? errBody.error : `Download failed (${res.status})`, res.status, errBody);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fallbackFileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
