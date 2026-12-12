/** اتصال WebSocket بخادم المنصة مع إعادة اتصال تلقائية (للصفحات المنشورة على الخادم فقط) */
export type Msg = { t: string; [k: string]: unknown };

export class ServerLink {
  private ws: WebSocket | null = null;
  private retry = 0;
  private fails = 0;
  private closed = false;
  private queue: string[] = [];
  connected = false;
  constructor(
    private params: Record<string, string>,
    private onMsg: (m: Msg) => void,
    private onStatus?: (up: boolean) => void,
  ) {
    this.open();
  }
  private url() {
    return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?${new URLSearchParams(this.params).toString()}`;
  }
  private open() {
    if (this.closed) return;
    const ws = new WebSocket(this.url());
    this.ws = ws;
    ws.onopen = () => {
      this.retry = 0;
      this.fails = 0;
      this.connected = true;
      this.onStatus?.(true);
      for (const s of this.queue.splice(0)) ws.send(s);
    };
    ws.onmessage = (e) => {
      let m: Msg;
      try {
        m = JSON.parse(String(e.data)) as Msg;
      } catch {
        return;
      }
      this.onMsg(m);
    };
    ws.onclose = (ev) => {
      this.ws = null;
      const was = this.connected;
      this.connected = false;
      if (was) this.onStatus?.(false);
      if (this.closed) return;
      if (ev.code === 4001) {
        this.onMsg({ t: 'revoked' });
        return;
      }
      this.fails++;
      if (!was && this.fails === 3) this.onMsg({ t: 'unreachable' });
      const wait = Math.min(10_000, 400 * 2 ** this.retry++) * (0.7 + Math.random() * 0.6);
      setTimeout(() => this.open(), wait);
    };
  }
  /** queue: رسائل مهمة (الحفظ) تُرسل بعد عودة الاتصال */
  send(m: Msg, queue = false) {
    const s = JSON.stringify(m);
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(s);
    else if (queue) {
      this.queue.push(s);
      if (this.queue.length > 30) this.queue.shift();
    }
  }
  close() {
    this.closed = true;
    this.ws?.close();
  }
}

export async function api<T = Record<string, unknown>>(path: string, body?: unknown, method?: string): Promise<{ ok: boolean; status: number; data: T }> {
  const r = await fetch(path, {
    method: method ?? (body === undefined ? 'GET' : 'POST'),
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'same-origin',
    cache: 'no-store',
  });
  let data: T;
  try {
    data = (await r.json()) as T;
  } catch {
    data = {} as T;
  }
  return { ok: r.ok, status: r.status, data };
}

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const safeUrl = (u: unknown) => (typeof u === 'string' && /^(https:\/\/|data:image\/)/.test(u) ? u : '');
