const TOKEN_KEY = 'kiruba.token';
import { demoApi, isDemoMode } from './demo';

export interface RowError {
  index: number;
  errors: string[];
}

export class ApiError extends Error {
  status: number;
  rowErrors?: RowError[];

  constructor(status: number, message: string, rowErrors?: RowError[]) {
    super(message);
    this.status = status;
    this.rowErrors = rowErrors;
  }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string | null) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  },
};

export const SESSION_EXPIRED_EVENT = 'kiruba:session-expired';

async function toApiError(res: Response): Promise<ApiError> {
  let message = res.statusText || `Request failed (${res.status})`;
  let rowErrors: RowError[] | undefined;
  try {
    const body = await res.json();
    if (body?.message) message = body.message;
    else if (body?.errors) message = Object.values(body.errors).flat().join(' ');
    else if (body?.title) message = body.title;
    rowErrors = body?.rowErrors ?? undefined;
  } catch {
    // Non-JSON error body: keep the status text.
  }
  return new ApiError(res.status, message, rowErrors);
}

async function send(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = tokenStore.get();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(`/api${path}`, { ...init, headers });
  if (res.status === 401 && token && !path.startsWith('/auth/login')) {
    tokenStore.set(null);
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }
  if (!res.ok) throw await toApiError(res);
  return res;
}

export async function api<T>(path: string, method: string = 'GET', body?: unknown): Promise<T> {
  if (isDemoMode) return demoApi<T>(path, method, body);
  const init: RequestInit = { method };
  if (body !== undefined) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify(body);
  }
  const res = await send(path, init);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Uploads a file as multipart/form-data (e.g. the Excel import). */
export async function upload<T>(path: string, file: File): Promise<T> {
  if (isDemoMode) throw new ApiError(501, `File import is unavailable in demo mode (${file.name}).`);
  const form = new FormData();
  form.append('file', file);
  const res = await send(path, { method: 'POST', body: form });
  return (await res.json()) as T;
}

/** Downloads a file endpoint (e.g. the Excel export) using the stored token. */
export async function download(path: string, fallbackName: string): Promise<void> {
  if (isDemoMode) throw new ApiError(501, 'Export is unavailable in demo mode.');
  const res = await send(path);
  const disposition = res.headers.get('Content-Disposition') ?? '';
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = match?.[1] ?? fallbackName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
