import { API_BASE_URL } from './config';
import { compressImageIfNeeded } from './imageCompression';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type TokenGetter = () => Promise<string | null>;

let tokenGetter: TokenGetter | null = null;

export function setTokenGetter(getter: TokenGetter | null): void {
  tokenGetter = getter;
}

export async function getAuthToken(): Promise<string | null> {
  if (!tokenGetter) return null;
  try {
    return await tokenGetter();
  } catch {
    return null;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`;
  const headers = new Headers(init.headers);

  const token = await getAuthToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData;
  if (!isFormData && init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...init, headers });

  if (!res.ok) {
    const contentType = res.headers.get('content-type') || '';
    let message = `Request failed (${res.status})`;
    if (contentType.includes('application/json')) {
      const errBody = await res.json().catch(() => null) as { error?: string; message?: string } | null;
      if (errBody?.error || errBody?.message) {
        message = errBody.error || errBody.message || message;
      }
    } else {
      const text = await res.text().catch(() => '');
      if (text) message = text;
    }
    throw new ApiError(message, res.status);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return (await res.json()) as T;
  }
  const text = await res.text();
  if (!text) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return text as unknown as T;
  }
}

export async function apiUploadFile(file: File): Promise<string> {
  const prepared = await compressImageIfNeeded(file);
  const formData = new FormData();
  formData.append('file', prepared);
  return apiFetch<string>('/api/upload', {
    method: 'POST',
    body: formData,
  });
}

export async function apiUploadPrivateFile(file: File, folder = 'kyc'): Promise<string> {
  const prepared = await compressImageIfNeeded(file);
  const formData = new FormData();
  formData.append('file', prepared);
  formData.append('folder', folder);
  return apiFetch<string>('/api/upload/private', {
    method: 'POST',
    body: formData,
  });
}

export async function apiDownloadBlob(path: string, filename: string): Promise<void> {
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`;
  const headers = new Headers();
  const token = await getAuthToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new ApiError(`Download failed (${res.status})`, res.status);
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

export function safeExternalUrl(url: string | null | undefined): string {
  if (!url || typeof url !== 'string') return '#';
  const trimmed = url.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed, typeof window !== 'undefined' ? window.location.origin : 'https://nutzycraft.com');
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    // ignore invalid URL
  }
  return '#';
}

export function validExternalUrl(url: string | null | undefined): string | null {
  const safe = safeExternalUrl(url);
  return safe === '#' ? null : safe;
}

export function formatCurrencyLkr(amount: number | null | undefined): string {
  return new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: 'LKR',
  }).format(amount ?? 0);
}

export function avatarFallback(name: string | null | undefined, size = 128): string {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'User')}&background=D4B69D&color=fff&size=${size}`;
}
