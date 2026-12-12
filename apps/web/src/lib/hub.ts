'use client';
import type { AnyHubMessage, HubRole } from '@batoot/shared';

export type HubMode = 'worker' | 'ws' | 'channel';
export type HubStatus = 'connecting' | 'open' | 'closed';

export interface HubClient {
  mode: HubMode;
  status: HubStatus;
  send(m: AnyHubMessage): void;
  on(cb: (m: AnyHubMessage) => void): () => void;
  onStatus(cb: (s: HubStatus) => void): () => void;
  close(): void;
}

const CHANNEL = 'batoot-hub';

declare global {
  interface Window {
    batootDesktop?: { hubUrl: string; token: string; sourceToken: string; version: string; invoke(cmd: string, args?: unknown): Promise<unknown> };
  }
}

/** يحدد مصدر المحور تلقائياً: معامل hub في الرابط، أو برنامج الكمبيوتر، أو قناة المتصفح */
export function detectHub(): { mode: HubMode; url?: string; token?: string } {
  if (typeof window === 'undefined') return { mode: 'channel' };
  const q = new URLSearchParams(window.location.search);
  const url = q.get('hub');
  if (url && /^wss?:\/\//.test(url)) return { mode: 'ws', url, token: q.get('k') ?? undefined };
  if (window.batootDesktop) return { mode: 'ws', url: window.batootDesktop.hubUrl, token: window.batootDesktop.token };
  // صفحات يقدمها البرنامج المحلي مباشرة (مصدر متصفح في OBS)
  if (window.location.port === '47821' || q.has('local')) {
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    return { mode: 'ws', url: `${proto}://${window.location.host}/ws`, token: q.get('k') ?? undefined };
  }
  return { mode: 'channel' };
}

/** معاملات روابط مصادر المتصفح داخل البرنامج (مفتاح القراءة المحلي) */
export function sourceParams(): string {
  return typeof window !== 'undefined' && window.batootDesktop ? `&local=1&k=${encodeURIComponent(window.batootDesktop.sourceToken)}` : '';
}

export function connectHub(opts: { mode: HubMode; role: HubRole; url?: string; token?: string; publish?: boolean; client?: string }): HubClient {
  const listeners = new Set<(m: AnyHubMessage) => void>();
  const statusListeners = new Set<(s: HubStatus) => void>();
  const emit = (m: AnyHubMessage) => listeners.forEach((l) => l(m));
  let status: HubStatus = 'connecting';
  const setStatus = (s: HubStatus) => {
    status = s;
    client.status = s;
    statusListeners.forEach((l) => l(s));
  };
  let closed = false;
  let sendImpl: (m: AnyHubMessage) => void = () => undefined;
  const cleanups: (() => void)[] = [];

  const client: HubClient = {
    mode: opts.mode,
    status,
    send: (m) => sendImpl(m),
    on(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    onStatus(cb) {
      statusListeners.add(cb);
      cb(status);
      return () => statusListeners.delete(cb);
    },
    close() {
      closed = true;
      cleanups.forEach((f) => f());
      setStatus('closed');
    },
  };

  if (opts.mode === 'worker') {
    const worker = new Worker(new URL('./hub.worker.ts', import.meta.url), { type: 'module' });
    const bc = opts.publish && typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL) : null;
    worker.onmessage = (ev) => {
      const m = ev.data as AnyHubMessage;
      emit(m);
      if (bc && (m.t === 'event' || m.t === 'effect' || m.t === 'alert' || m.t === 'state' || m.t === 'control' || m.t === 'overlayConfig')) bc.postMessage(m);
    };
    if (bc) {
      // صفحات أخرى في نفس المتصفح (لعبة/أوفرلاي) ترسل نتائجها وأوامرها عبر القناة
      bc.onmessage = (ev) => {
        const m = ev.data as AnyHubMessage;
        if (m.t === 'ack' || m.t === 'gameState' || m.t === 'control') worker.postMessage(m);
        emit(m);
      };
    }
    sendImpl = (m) => {
      worker.postMessage(m);
      if (bc && m.t === 'overlayConfig') bc.postMessage(m);
    };
    cleanups.push(() => {
      worker.terminate();
      bc?.close();
    });
    setStatus('open');
  } else if (opts.mode === 'channel') {
    const bc = new BroadcastChannel(CHANNEL);
    bc.onmessage = (ev) => emit(ev.data as AnyHubMessage);
    sendImpl = (m) => bc.postMessage(m);
    const hello = () => bc.postMessage({ t: 'hello', role: opts.role });
    hello();
    const iv = setInterval(hello, 2000);
    cleanups.push(() => {
      clearInterval(iv);
      bc.close();
    });
    setStatus('open');
  } else {
    let ws: WebSocket | null = null;
    let backoff = 500;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const queue: AnyHubMessage[] = [];
    const open = () => {
      if (closed) return;
      setStatus('connecting');
      ws = new WebSocket(opts.url!);
      ws.onopen = () => {
        backoff = 500;
        ws!.send(JSON.stringify({ t: 'hello', role: opts.role, token: opts.token, client: opts.client }));
        while (queue.length) ws!.send(JSON.stringify(queue.shift()));
        setStatus('open');
      };
      ws.onmessage = (ev) => {
        try {
          emit(JSON.parse(String(ev.data)));
        } catch {
          /* رسالة تالفة */
        }
      };
      ws.onclose = () => {
        if (closed) return;
        setStatus('connecting');
        // إعادة اتصال تلقائية بتأخير متزايد مع عشوائية لتجنب الإغراق
        timer = setTimeout(open, backoff + Math.random() * 300);
        backoff = Math.min(8000, backoff * 2);
      };
      ws.onerror = () => ws?.close();
    };
    sendImpl = (m) => {
      if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m));
      else if (queue.length < 200) queue.push(m);
    };
    open();
    cleanups.push(() => {
      clearTimeout(timer);
      ws?.close();
    });
  }
  return client;
}
