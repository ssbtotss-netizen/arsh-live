'use client';

/** عنوان الخادم: من متغير البيئة وقت البناء، أو نفس الأصل على /api */
export function apiBase(): string {
  const env = process.env.NEXT_PUBLIC_API_URL;
  if (env) return env.replace(/\/$/, '');
  if (typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)) return `http://${window.location.hostname}:4000`;
  return '/api';
}

/** رابط WebSocket مطلق للخادم — يعمل مع عنوان كامل أو مع /api على نفس النطاق (متصفحات OBS القديمة لا تقبل روابط نسبية) */
export function wsUrl(path = '/ws'): string {
  const u = new URL(apiBase(), window.location.href);
  u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:';
  return u.href.replace(/\/$/, '') + path;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${apiBase()}${path}`, {
      method: init.method ?? (init.body ? 'POST' : 'GET'),
      credentials: 'include',
      headers: init.body ? { 'Content-Type': 'application/json', 'X-Requested-With': 'batoot' } : { 'X-Requested-With': 'batoot' },
      body: init.body ? JSON.stringify(init.body) : undefined,
      signal: init.signal,
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'تعذر الاتصال بالخادم');
  }
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }
  if (!res.ok) {
    const d = (data ?? {}) as { code?: string; message?: string | string[] };
    const msg = Array.isArray(d.message) ? d.message.join('، ') : d.message;
    throw new ApiError(res.status, d.code ?? `HTTP_${res.status}`, msg || `HTTP ${res.status}`);
  }
  return data as T;
}

export interface Me {
  id: string;
  email: string;
  displayName: string;
  role: 'user' | 'admin';
  plan: string;
  planExpiresAt: string | null;
  createdAt: string;
}

export function errorText(e: unknown, ar = true): string {
  if (e instanceof ApiError) {
    if (e.code === 'NETWORK') return ar ? 'الخادم غير متصل حالياً. شغّل الخادم (pnpm dev:server) أو تحقق من NEXT_PUBLIC_API_URL.' : 'Server is not reachable. Start it (pnpm dev:server) or check NEXT_PUBLIC_API_URL.';
    return e.message;
  }
  return ar ? 'حدث خطأ غير متوقع' : 'Unexpected error';
}
